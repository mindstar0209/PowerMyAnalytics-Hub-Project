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
import * as httpErrors from 'http-errors';
import {Storage} from '@google-cloud/storage';

function reportMaker(
  type: string,
  joins: any = {},
  dataAvailabilityDays: DateRange<number> = {
    start: 0,
    end: Infinity,
  }
) {
  class MockReport extends ConnectorReport {
    type = type;
    joins = joins;
    dataAvailabilityDays = dataAvailabilityDays;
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

const MIX_AND_MATCH_ERROR =
  "Can't mix and match fields from different tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-can-t-mix-and-match-fields-from-different-tables-for-debugging-purposes-your-subscription-id-is#Cause";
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

  it('should call custom report', async () => {
    const schema = await connector.getSchema({}, false);
    schema.push({
      name: 'custom_obj_mecum_ticket_auction_id',
      tables: ['custom_obj_mecum_ticket'],
      label: `custom object`,
      description: 'custom',
      requestColumn: 'custom_obj_mecum_ticket_auction_id',
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'TEXT'} as any,
      live: true,
      dynamicSubtype: 'custom_obj_mecum_ticket',
    });

    const report = new ConnectorReporter(
      connector,
      organization,
      account,
      {...params, fields: new Set(['custom_obj_mecum_ticket_auction_id'])},
      reqParams,
      schema
    );
    connector.reports.push(new (reportMaker('custom_objects'))());
    await report.init();
    await report.get();
    expect(report.report.type).toEqual('custom_objects');
    expect(report.report.dynamicSubtype).toEqual('custom_obj_mecum_ticket');
  });

  it('should throw mix and match error for 2 custom fields', async () => {
    const schema = await connector.getSchema({}, false);
    schema.push(
      {
        name: 'custom_obj_mecum_ticket_auction_id',
        tables: ['custom_obj_mecum_ticket'],
        label: `custom object`,
        description: 'custom',
        requestColumn: 'custom_obj_mecum_ticket_auction_id',
        dataType: 'STRING',
        semantics: {conceptType: 'DIMENSION', semanticType: 'TEXT'} as any,
        live: true,
        dynamicSubtype: 'custom_obj_mecum_ticket',
      },
      {
        name: 'custom_obj_other_test_id',
        tables: ['custom_obj_other'],
        label: `custom object`,
        description: 'custom',
        requestColumn: 'custom_obj_other_test_id',
        dataType: 'STRING',
        semantics: {conceptType: 'DIMENSION', semanticType: 'TEXT'} as any,
        live: true,
        dynamicSubtype: 'custom_obj_other',
      }
    );

    const report = new ConnectorReporter(
      connector,
      organization,
      account,
      {...params, fields: new Set(['custom_obj_mecum_ticket_auction_id', 'custom_obj_other_test_id'])},
      reqParams,
      schema
    );
    await expect(report.init()).rejects.toThrow(new httpErrors.BadRequest(MIX_AND_MATCH_ERROR));
  });

  it('should throw mix and match error for custom field and field from other table', async () => {
    const schema = await connector.getSchema({}, false);
    schema.push(
      {
        name: 'custom_obj_mecum_ticket_auction_id',
        tables: ['custom_obj_mecum_ticket'],
        label: `custom object`,
        description: 'custom',
        requestColumn: 'custom_obj_mecum_ticket_auction_id',
        dataType: 'STRING',
        semantics: {conceptType: 'DIMENSION', semanticType: 'TEXT'} as any,
        live: true,
        dynamicSubtype: 'custom_obj_mecum_ticket',
      },
      {
        name: 'real_table_date',
        tables: ['real_table'],
        label: 'real_table field',
        description: 'real_table',
        requestColumn: 'real_table_date',
        dataType: 'DATE',
        semantics: {conceptType: 'DIMENSION', semanticType: 'DATE'} as any,
        live: false,
      }
    );

    const report = new ConnectorReporter(
      connector,
      organization,
      account,
      {...params, fields: new Set(['custom_obj_mecum_ticket_auction_id', 'real_table_date'])},
      reqParams,
      schema
    );
    await expect(report.init()).rejects.toThrow(new httpErrors.BadRequest(MIX_AND_MATCH_ERROR));
  });
});
