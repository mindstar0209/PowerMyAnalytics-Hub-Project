import {ConnectorReporter, ReportDataConfig, RequestParams} from './connector.reporter';
import {Connector} from '../connector';
import {ReportParams} from './connector.reporter.schema';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {accountsService, organizationsService, sql} from '@pma-functions/core/src/services';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {Metadata} from '../../metadata/metadata';
import {ConnectorReport, LifetimeConnectorReport} from '../report/connector.report';
import {ConnectorConfig} from '../config/connector.config';
import {ProviderAccountDocument, Token} from '../../account.document';
import {OrganizationDocument} from '@pma/shared/types/organization';
import {ConnectorSchema} from '../schema/connector.schema';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {Provider} from '../../base.provider';
import {ClientCredentialsAuth} from '../../auth/client-credentials.auth';
import {Storage} from '@google-cloud/storage';
import {ReportQuery} from './connector.reporter.query';
import {SchemaItem} from '@pma/shared/types/connector';

class MockReportQuery extends ReportQuery {
  queryData: any[];

  constructor(reporter: ConnectorReporter, public query: any, public data: any[]) {
    super(reporter, query);
    this.queryData = data;
  }

  async getData(uniqueMainColumnNames: string[], joinTablesSchema: SchemaItem[]): Promise<any[]> {
    return this.queryData;
  }
}

const COLUM_THAT_NOT_EXIST = 'column_that_doesnt_exist';
const liveSchemaItem: SchemaItem = {
  name: COLUM_THAT_NOT_EXIST,
  requestColumn: COLUM_THAT_NOT_EXIST,
  label: 'test',
  tables: ['table_that_doesnt_exist'],
  dataType: 'STRING',
  semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
  description: 'test',
  live: true,
};

function reportMaker(
  type: string,
  joins: any = {},
  dataAvailabilityDays: DateRange<number> = {
    start: 0,
    end: Infinity,
  },
  kind?: 'daily' | 'lifetime' | 'invariant',
  isCache?: boolean
) {
  class MockReport extends ConnectorReport {
    type = type;
    joins = joins;
    dataAvailabilityDays = dataAvailabilityDays;
    kind = kind || 'daily';
    isCache = isCache || true;
  }

  return MockReport;
}

class DummyConnectorConfig extends ConnectorConfig {}

class DummyAuth extends ClientCredentialsAuth {
  constructor() {
    super('mock', {
      tokenHost: '-',
      tokenPath: '-',
    });
  }

  async account(token: Token) {
    return {
      id: 'test',
      name: 'test',
      email: null,
      photoURL: null,
    };
  }

  async getTokenByData(account: ProviderAccountDocument) {
    return {};
  }
}

class DummyProvider extends Provider {
  type = 'mock';

  metadata = new Metadata('mock', 'Mock', {base: '', contrast: ''});
  auth = new DummyAuth();
}

class DummyConnector extends Connector {
  type = 'mock';
  provider = new DummyProvider();
  config = new DummyConnectorConfig();
  dataStudioConfig = {} as any;
  reports = [new (reportMaker('mock'))()];

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}

describe('ConnectorReporter V3 Compatability', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let connector: Connector;
  let params: ReportParams;
  let reqParams: RequestParams;
  let account: ProviderAccountDocument;
  let organization: DocumentSnapshot<OrganizationDocument>;

  function setupSchemaSpies() {
    const ref = testEnvironment.database.ref('/schema/');
    jest.spyOn(connector.schema, 'getMetadata').mockReturnValue(Promise.resolve([ref, {}]));
    jest.spyOn(connector.schema, 'columns').mockReturnValue(Promise.resolve([]));
  }

  beforeEach(async () => {
    connector = new DummyConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
    setupSchemaSpies();

    params = {
      dateRange: {start: new Date(0), end: new Date()},
      fields: new Set([]),
      config: {} as ReportDataConfig,
      filters: null as any,
      options: {
        aggregate: true,
      },
    };
    reqParams = {
      uid: 'test-uid',
      executionId: 'test-executionId',
      source: 'test-source' as any,
    };

    organization = await organizationSnapshot({
      connections: {'mock-test': {}},
      billing: {
        subscriptionId: '1234567890',
        status: 'trial',
      },
    });

    const accountSnapshotBefore = await accountSnapshot({type: 'mock', id: 'test'});
    account = await connector.provider.auth.getAccount(accountSnapshotBefore);
  });

  async function organizationSnapshot(doc: any = {}) {
    await organizationsService.create('testOrg', {integrations: {}, ...doc});
    return organizationsService.get('testOrg');
  }

  async function accountSnapshot(doc: any = {}) {
    await accountsService.create('mock-test', {...doc});
    return accountsService.get('mock-test');
  }

  it('should get subscription id and trial status from account', async () => {
    const schema = await connector.getSchema({});

    params.fields = new Set(['Subscription', 'Trial']);
    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();
    const response = await report.get();

    expect(response.schema.map(f => f.name)).toEqual(['Subscription', 'Trial']);
    expect(response.executionId).toEqual('test-executionId');
    expect(response.data).toEqual([
      {
        Subscription: '34567890',
        Trial: 'Active',
      },
    ]);
  });

  const SIMPLE_MAILCHIMP_SCHEMA: Dictionary = {
    archive_url: {
      name: 'archive_url',
      requestColumn: 'archive_url',
      label: 'Archive URL',
      tables: ['campaigns_dimensions'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
      description: "The link to the campaign's archive version in ISO 8601 format.",
      join: ['campaigns_dimensions'],
    },
    bounces_hard_bounces: {
      name: 'bounces_hard_bounces',
      requestColumn: 'bounces_hard_bounces',
      label: 'Hard bounces',
      tables: ['campaigns'],
      dataType: 'NUMBER',
      semantics: {conceptType: 'METRIC', semanticGroup: 'NUMERIC'},
      description: 'The total number of hard bounced email addresses.',
      join: ['campaigns', 'campaigns_dimensions'],
    },
    send_time: {
      name: 'send_time',
      requestColumn: 'send_time',
      label: 'Delivered',
      tables: ['automation_emails', 'campaigns', 'campaigns_dimensions'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY_HOUR', semanticGroup: 'DATETIME'},
      description: 'The date and time the campaign completed sending from Mailchimp servers.',
      join: ['automation_emails', 'campaigns', 'campaigns_dimensions'],
    },
  };

  function mailchimpSetup(fields: string[]) {
    connector.reports.pop();
    connector.reports.push(
      new (reportMaker(
        'campaigns',
        {
          campaigns_dimensions: {keys: ['campaign_id']},
        },
        {
          start: 3,
          end: 30,
        }
      ))()
    );
    connector.reports.push(new (reportMaker('campaigns_dimensions'))());

    const customSchema = fields.map(f => SIMPLE_MAILCHIMP_SCHEMA[f]);
    connector.schema = new ConnectorSchema(connector.type, testEnvironment.database, customSchema, new Set());
    setupSchemaSpies();
    params.fields = new Set(fields);
  }

  it('should not "Reduce of empty array with no initial value"', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);
    params.options.live = true;

    const schema = await connector.getSchema({}, false);

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();
    // Used to throw: "TypeError: Reduce of empty array with no initial value"
    await expect(report.get()).resolves.toBeTruthy();
  });

  it('should not join when it is not necessary', async () => {
    mailchimpSetup(['archive_url']);
    params.options.live = true;

    const schema = await connector.getSchema({}, false);

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    // Used to choose "campaigns" as main table because of the join and tables priority
    await expect(report.report.type).toEqual('campaigns_dimensions');
  });

  it('should perform join when needed', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);
    const schema = await connector.getSchema({}, false);
    for (const report of connector.reports) {
      report.isLive = false;
    }

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    const [query] = report.queries;
    const sqlSpy = jest.spyOn(report.sql, 'query').mockReturnValue(Promise.resolve([]));
    jest.spyOn(query, 'getJoinedCachedData').mockReturnValue(
      Promise.resolve([
        {
          archive_url: '123',
          bounces_hard_bounces: 123,
        },
      ])
    );
    const response = await report.get();
    expect(sqlSpy).not.toHaveBeenCalled();
    expect(response.data).toEqual([
      {
        archive_url: '123',
        bounces_hard_bounces: 123,
      },
    ]);
  });

  it('should not search for coverage when date column is requested', async () => {
    mailchimpSetup(['send_time']);
    const schema = await connector.getSchema({}, false, false);
    const campaignsReport = connector.reports[0];

    class MockLifetimeReport extends LifetimeConnectorReport {
      type = campaignsReport.type;
      joins = campaignsReport.joins;

      snapshotDateColumn = 'day';
      dateColumns = ['send_time'];
      groupKeys = ['campaign_id'];
    }

    connector.reports[0] = new MockLifetimeReport();
    expect(connector.reports.length).toEqual(2);

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    const sqlSpy = jest.spyOn(sql, 'getCoverage').mockReturnValue(Promise.resolve(params.dateRange));
    await report.init();
    expect(sqlSpy).not.toHaveBeenCalled();
  });

  it('should get empty response when date range is not available', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);

    const schema = await connector.getSchema({}, false);

    params.dateRange = {
      start: new Date(Date.now() - 45 * dayTime),
      end: new Date(Date.now() - 40 * dayTime),
    };
    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    const response = await report.get();

    expect(response.data).toEqual([]);
  });

  it('should initiate report when date range is narrowed by data availability', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);

    const schema = await connector.getSchema({}, false);

    params.dateRange = {
      start: new Date(Date.now() - 45 * dayTime),
      end: new Date(Date.now() - 2 * dayTime),
    };
    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    expect(toShortISO(report.params.dateRange.start)).toEqual(toShortISO(new Date(Date.now() - 30 * dayTime)));
    expect(toShortISO(report.params.dateRange.end)).toEqual(toShortISO(new Date(Date.now() - 3 * dayTime)));
  });

  it('should initiate report when date range is not effected by data availability', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);

    const schema = await connector.getSchema({}, false);

    const start = new Date(Date.now() - 25 * dayTime);
    const end = new Date(Date.now() - 5 * dayTime);

    params.dateRange = {start, end};
    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    expect(toShortISO(report.params.dateRange.start)).toEqual(toShortISO(start));
    expect(toShortISO(report.params.dateRange.end)).toEqual(toShortISO(end));
  });

  it('should update account usage', async () => {
    mailchimpSetup(['archive_url', 'bounces_hard_bounces']);
    params.options.live = true;

    const schema = await connector.getSchema({}, false);

    expect(account.usage).not.toBeDefined();

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);
    await report.init();

    const accountSnapshotAfter = await accountsService.get('mock-test');
    account = await connector.provider.auth.getAccount(accountSnapshotAfter);
    expect(account.usage).toBeDefined();
  });

  it('Generator should return that same response', async () => {
    const data = [
      {date: '2024-01-11', clicks: 102, impressions: 200},
      {date: '2024-01-10', clicks: 20, impressions: 54},
    ];

    const schema = [{name: 'date'}, {name: 'clicks'}, {name: 'impressions'}] as SchemaItem[];

    const report = new ConnectorReporter(connector, organization, account, params, reqParams, schema);

    // should use Array.fromAsync when we move to ES2022
    // const response = report.buildStringResponse(data, schema, null)
    // const responseString = (await Array.fromAsync(response)).join()
    let responseString = '';
    for await (const jsonChunk of report.buildStringResponse(data, schema, null)) {
      responseString += jsonChunk;
    }

    // Parse the response string into a JSON object
    const reportResponse = JSON.parse(responseString);
    expect(reportResponse).toEqual({schema, executionId: null, data});
  });

  it('sharedTables should work for unknown reports', async () => {
    const report = new ConnectorReporter(connector, organization, account, params, reqParams, []);

    report.connector.fallbackReport = new (reportMaker('fallback'))();
    await report.init();

    // Initialize two fields that come from a custom table we don't have a report of
    const customTableName = 'custom_table_name_that_doesnt_exist';
    const fieldsTables = [[customTableName], [customTableName]];

    const sharedTables = report.sharedTables(fieldsTables);
    expect(sharedTables).toEqual(customTableName);
  });

  it('getData should not filter request columns by report type', async () => {
    const mockReportData = [{other_live_field: 41, column_that_doesnt_exist: 'test'}];
    const mockReportConfig = [liveSchemaItem] as SchemaItem[];
    const report = new ConnectorReporter(
      connector,
      organization,
      account,
      {...params, fields: new Set([COLUM_THAT_NOT_EXIST])},
      reqParams,
      mockReportConfig
    );

    report.connector.fallbackReport = new (reportMaker('fallback'))();
    await report.init();
    const query = new MockReportQuery(report, {}, mockReportData);
    report.queries = [query];

    const data = await report.getData();

    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toHaveProperty(COLUM_THAT_NOT_EXIST);
  });

  it('getData should filter request columns by report type', async () => {
    const expectedData = [{send_time: '1708346560'}];
    const expectedRequestField = 'send_time';
    const mockReportConfig = [liveSchemaItem, SIMPLE_MAILCHIMP_SCHEMA[expectedRequestField]] as SchemaItem[];

    connector.reports.pop();
    connector.reports.push(
      new (reportMaker(
        'campaigns_dimensions',
        {},
        {
          start: 0,
          end: 0,
        },
        'invariant'
      ))()
    );
    const report = new ConnectorReporter(
      connector,
      organization,
      account,
      {...params, fields: new Set([expectedRequestField])},
      reqParams,
      mockReportConfig
    );

    report.connector.fallbackReport = new (reportMaker('fallback'))();
    await report.init();
    const query = new MockReportQuery(report, {}, expectedData);
    report.queries = [query];

    const data = await report.getData();

    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toHaveProperty(expectedRequestField);
  });

  it('options live should set forcedLive to true', async () => {
    const defaultReport =  new (reportMaker('default_report'))();
    connector.reports.pop();
    connector.reports.push(defaultReport);
    const schemaItem = {
      name: 'test',
      requestColumn: 'test',
      label: 'test',
      tables: ['default_report'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
      description: 'test',
    } as SchemaItem;
    const testParams = {
      fields: new Set(['test']),
      options: {},
      dateRange: {
        start: new Date(0),
        end: new Date(Infinity),
      },
      config: [],
    };
    const report = new ConnectorReporter(connector, organization, account, testParams, reqParams, [schemaItem]);

    expect(report.forcedLive).toBeFalsy();
  });

  it('options live should set forcedLive to true', async () => {
    const optionalLiveReport = new (reportMaker('optional_live'))();
    connector.reports.pop();
    connector.reports.push(optionalLiveReport);
    const schemaItem = {
      name: 'test',
      requestColumn: 'test',
      label: 'test',
      tables: ['optional_live'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
      description: 'test',
    } as SchemaItem;
    const testParams = {
      fields: new Set(['test']),
      options: {live: true},
      dateRange: {
        start: new Date(0),
        end: new Date(Infinity),
      },
      config: [],
    };
    const report = new ConnectorReporter(connector, organization, account, testParams, reqParams, [schemaItem]);
    await report.init();

    expect(report.forcedLive).toBeTruthy();
  });

  it('isCache false should set forcedLive to true', async () => {
    const alwaysLiveReport = new (reportMaker('always_live', [], {} as any, 'lifetime', false))();
    connector.reports.pop();
    connector.reports.push(alwaysLiveReport);
    const schemaItem = {
      name: 'test',
      requestColumn: 'test',
      label: 'test',
      tables: ['always_live'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
      description: 'test',
    } as SchemaItem;
    const testParams = {
      fields: new Set(['test']),
      options: {live: true},
      dateRange: {
        start: new Date(0),
        end: new Date(Infinity),
      },
      config: [],
    };
    const report = new ConnectorReporter(connector, organization, account, testParams, reqParams, [schemaItem]);
    await report.init();

    expect(report.forcedLive).toBeTruthy();
  });

  it('any live field in schema should set forcedLive to true', async () => {
    const optionalLiveReport = new (reportMaker('schema_live'))();
    connector.reports.pop();
    connector.reports.push(optionalLiveReport);
    const schemaItem = {
      name: 'test',
      requestColumn: 'test',
      label: 'test',
      tables: ['schema_live'],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'URL'},
      description: 'test',
      live: true,
    } as SchemaItem;
    const testParams = {
      fields: new Set(['test']),
      options: {live: true},
      dateRange: {
        start: new Date(0),
        end: new Date(Infinity),
      },
      config: [],
    };
    const report = new ConnectorReporter(connector, organization, account, testParams, reqParams, [schemaItem]);

    await report.init();

    expect(report.forcedLive).toBeTruthy();
  });
});
