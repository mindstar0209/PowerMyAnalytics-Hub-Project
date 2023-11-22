import {InitialTask, Task, Tasker, TaskManager} from '../../background/tasker/tasker';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {wait} from '../../../../shared/utils/wait/wait';
import {ConnectorOAuthProvider} from './base.oauth';
import {ProviderAccountDocument} from './account.document';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import * as express from 'express';
import * as compression from 'compression';
import * as cors from 'cors';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware} from '../../http/middlewares/organization.middleware';
import * as functions from 'firebase-functions';
import {accountMiddleware} from '../../http/middlewares/account.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import * as adminTypes from 'firebase-admin';
import {dayOffset, dayTime, hourTime, mysqlDate, toShortISO} from '../../../../shared/utils/date/date';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ConnectorSchema, DEFAULT_LANG} from '../../utils/schema-maker/schema-maker';
import {
  AuthorizationError,
  BadRequestError,
  CodedError,
  InvalidConfigRequestError,
  ServerError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
  UnrecoverableError,
} from '../../utils/errors/errors';
import {DataConnectorReport, ReportRequestParams, ReportResponse} from './report/base.report';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';

import {
  AsyncComplexResponse,
  ComplexDataResponse,
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from './data-response/data-response';
import {v4 as uuid} from 'uuid';
import {cloneDeep} from 'lodash';
import {admin, functionsURL, tasksBucket} from '../../firebase';
import {DataConnectorTemplateTester} from './base.connector.template-tester';
import {escapeDBString} from '../../utils/escape-db-string/escape-db-string';
import {ConnectorColor} from '../../../../shared/interfaces/connector-color';
import {chunkArrayIterator} from '../../../../shared/utils/chunk-array/chunk-array';
import {optionalMiddleware} from '../../http/middlewares/optional.middleware';
import {currencies} from '../../../../shared/utils/currencies/currencies';
import {flatArrayList, isIterable} from '../../utils/flat-array/flat-array';
import {currentTotalMemory} from '../../../../shared/utils/inspect/memory';
import {accountsService, organizationsService, sql} from '../../services';
import {getMissingCoverageTasks} from '../../tools/fix_missing_coverage';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {SystemLogEntry} from '../../services/system-logs/system-logs.service';
import {GetFilesOptions} from '@google-cloud/storage/build/src/bucket';

const md5 = require('js-md5');
const moment = require('moment-timezone');

export interface GoogleAnalyticsConnectorConfig {
  date?: string[];
  source?: string[];
  medium?: string[];
  campaign?: string[];
  adContent?: string[];
  keyword?: string[];
  adMatchedQuery?: string[];
  adDestinationUrl?: string[];
  adCost?: string[];
  adClicks?: string[];
  impressions?: string[];
}

export interface ExtraTablesJoinContent<T extends string = string> {
  keys: string[];
  canUseQuery?: boolean; // get all without using specifics ids
  isUnique?: boolean; // 1 row per key in joined table
  onlyLastRow?: boolean;
  filters?: string[][];
  extra?: ExtraTablesJoin<T>;
}

export type ExtraTablesJoin<T extends string = string> = TypedDictionary<T, ExtraTablesJoinContent>;

export interface ReportDataConfig {
  type: string;
  fields?: string[];
  live?: boolean;
  page?: any;
}

export interface DataStudioConfig {
  sourceNames?: string[]; // source must be the id a source from this list https://github.com/googledatastudio/ds-data-registry/tree/master/sources
  appsScriptId?: string;
  deploymentId: string;
  templateId?: string;
}

export type DatesConfig<T extends string = string> = TypedDictionary<
  T,
  {displayName: string; options: ConfigItem['options']}
>;

export abstract class DataConnector<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>,
  S extends ReportDataConfig = ReportDataConfig
> implements TaskManager
{
  readonly isV4Migrated: boolean = false;

  // Connector Metadata
  readonly title: string = this.provider.title; // Title of the connector (e.g. Facebook Ads)
  readonly wwwConnectorId: string = this.type; // Id for link to www website

  color: ConnectorColor = this.provider.color;
  logoName: string = this.provider.logoName;
  public readonly dataStudioType: string = this.type; // Type for data studio, for connectors like instagram_ads
  readonly thirdPartyConnector: boolean = false; // Is this a third party connector (free, no support)

  readonly configMainKey?: string; // What is the main field in the config
  readonly configSecondaryKey?: string; // What is the secondary field in the config? Will replace configMainKey if not defined
  readonly mainKey: string = 'account_id';
  readonly queriesGroupKeys?: string[]; // used to group different queries
  readonly queriesGroupUniqueKeys: string[] = []; // used to filter items in the same group
  readonly dateColumn: string = 'date';

  readonly isCurrencySupported: boolean = false; // Which connectors can edit the currency symbol during config
  readonly isBucketsSupported: boolean = false; // Which connectors can use buckets for reporting
  readonly lifetimeReporting: Dictionary<[S['type'], string[], boolean?]> = {}; // What table, what is the travel key, and what are the table's unique keys, isOnlyLastDay - don't mix data from multiple days
  readonly onlyLastDay: TypedDictionary<S['type'], number> = {}; // Lifetime, but still can snapshot days in the past
  readonly noOverride: Set<S['type']> = new Set(); // Do not delete from DB if nothing was found
  readonly tasksIncludeQuery: boolean = true; // Do we include the query in the DB or not
  readonly dontFetch: Set<S['type']> = new Set(); // Is there anything we don't want to cache?
  readonly forcedCache: Set<S['type']> = new Set(); // Never perform live requests for this types
  readonly childTables: TypedDictionary<S['type'], S['type'][]> = {};
  readonly dateRangeSensitiveSecondaryKey?: string; // What is the secondary key for dateRangeSensitive, should match one of the queries keys
  readonly dateRangeSensitive: TypedDictionary<S['type'], number | TypedDictionary<string, number>> = {}; // Maximum gap in a single task
  readonly dateRangeInvariant: Set<S['type']> = new Set(); // Doesn't matter what date range is given
  readonly dateRangeExclusive: Set<S['type']> = new Set(); // Reports that use exclusive date range (doesn't include last day)
  readonly manualBackfillIgnoreTypes: Set<S['type']> = new Set(); // What report types should not trigger on manual user backfill
  readonly interpolationIgnoreTypes: Set<S['type']> = new Set(); // What report types should not make interpolation in report
  readonly overrideQueryDays: Dictionary<number> = {}; // In days, what is the default we want to query a specific type
  readonly firstCronDays: number = 365 + 30; // 13 months
  tablesPriority: string[] = []; // Left-to-right priority of table to fetch from, given fields exist in multiple tables
  tablesJoin: TypedDictionary<S['type'], ExtraTablesJoin<S['type']>> = {}; // An object, keyed with the MAIN report table, valued with another object keyed with the OTHER tables, valued with an array of join keys
  readonly asyncPollingWait: number = 1000; // For asynchronous tasks, how long to wait between polling
  readonly asyncPrefix: string = 'zzzz'; // Last in the list
  readonly googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig; // Mapping of fields for Google Analytics Imports
  abstract readonly dataStudioConfig: DataStudioConfig;
  readonly reportTypes: S['type'][] = [];
  readonly optionalQueries: Set<string> = new Set();
  readonly noQueriesCustomErrors: TypedDictionary<S['type'], string> = {};
  readonly templateTester: DataConnectorTemplateTester = new DataConnectorTemplateTester(this);
  readonly schemaMaker: ConnectorSchema = new ConnectorSchema(this, hourTime);
  readonly datesConfig: DatesConfig<S['type']> = {};
  protected readonly tasksCollection: string = 'accounts';
  protected readonly minTaskDays: number = 2;
  protected readonly taskTimes: Dictionary<null | Set<string>> = {0: null};
  protected readonly tasksManagementParallelCounter: number | null = null;

  private tasker!: Tasker;

  protected constructor(public type: string, public provider: R) {}

  attachTasker(tasker: Tasker) {
    this.tasker = tasker;
  }

  // Init is applying some settings automatically based on other settings.
  // It cannot be called by the constructor here, because it relies on child classes overriding properties.
  public init() {
    // all lifetime reports are by default not split
    Object.keys(this.lifetimeReporting).forEach((report: S['type']) => {
      if (!(report in this.dateRangeSensitive)) {
        this.dateRangeSensitive[report] = Infinity;
      }
    });

    // add child table to dontFetch
    flatArrayList(Object.values(this.childTables)).forEach(t => this.dontFetch.add(t));
  }

  // Get data live from the connector for a given account
  abstract reportData(account: T, dateRange: DateRange, config: S): Promise<DataResponse>;

  // Check if asynchronous report detailed in `reportInfo` is ready
  async asyncReportStatus(account: T, dateRange: DateRange, config: S, reportInfo: any): Promise<any> {
    return this.provider.asyncReportStatus(account, dateRange, config, reportInfo);
  }

  // Download the asynchronous report detailed in `reportInfo` and `reportStatus`
  async asyncReportData(
    account: T,
    dateRange: DateRange,
    config: S,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    return this.provider.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // In the case where data is asynchronous
  async syncAsyncReportData(account_: T, dateRange: DateRange, config: S, reportInfo: any): Promise<DataResponse> {
    let reportStatus: any, account: T;
    do {
      await wait(this.asyncPollingWait);
      console.info('Polling report', reportInfo);

      account = await this.provider.getAccountByData(account_); // Refresh token if needed
      try {
        reportStatus = await this.asyncReportStatus(account, dateRange, config, reportInfo);

        if (reportStatus instanceof DataResponse) {
          return reportStatus;
        }
      } catch (e) {
        // In case of reset task, go into a recursion loop
        if (e instanceof TryAgainSoonResetAuxiliaryError) {
          return new DataResponse(await this.syncData(account, dateRange, config));
        }
        if (!(e instanceof TryAgainSoonError)) {
          throw e;
        }
      }
    } while (!reportStatus);

    console.info('Getting Report Data', reportStatus);
    account = await this.provider.getAccountByData(account); // Refresh token if needed
    return this.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // Synchronize the process of asynchronous report by creating the report, polling its status, and finally downloading it
  async syncData(account: T, dateRange: DateRange, config: S, asyncData?: any): Promise<any[]> {
    const report: DataResponse = asyncData
      ? await this.syncAsyncReportData(account, dateRange, config, asyncData)
      : await this.reportData(account, dateRange, config);

    // For debugging help
    if (Array.isArray(report)) {
      throw new UnrecoverableError('reportData returned an array');
    }

    const data: any[] = Array.from(isIterable(report.data) ? report.data : report.data[config.type]);

    if (report.extras.length === 0) {
      return data;
    }

    const extraData: any[][] = await Promise.all(
      report.extras.map(async extra => {
        if (extra instanceof AsyncComplexResponse) {
          return this.syncData(account, dateRange, config, extra.data);
        } else if (extra instanceof PaginationComplexResponse) {
          return this.syncData(account, dateRange, {...config, page: extra.page}, asyncData);
        } else if (extra instanceof DateSplitComplexResponse) {
          const newAsyncData = extra.resetAsync ? undefined : asyncData;
          return this.syncData(account, {...dateRange, start: extra.start, end: extra.end}, config, newAsyncData);
        } else {
          throw new ServerError('Unhandled async response type');
        }
      })
    );

    return data.concat(...extraData);
  }

  // Some information regarding the accounts the user has connected with a given organization
  info(account: T): ConfigItem[] {
    // const paragraphs = [
    //   `Data Studio connectors can currently only handle queries that take less than 6 minutes to run, so we cache your latest data daily! If you specify a date range not covered by the data we cache, we trigger a live data request that relies on the 3rd-party APIs availability.`,
    //   `Logged into ${this.title} with ${connections.length} user accounts: ${connections.map(c => c.data.displayName + ` (${c.data.email})`).join(', ')}.`,
    //   // `To add more/manage ${this.title} user accounts, visit ${this.provider.redirectUri}.`
    // ];
    //
    // return paragraphs.map(p => ({type: 'INFO', name: 'info', text: p}));

    return [];
  }

  // Get parameters for interface config for an account
  async accountConfig(account: T, isTasker = false): Promise<ConfigItem[]> {
    if (isTasker) {
      // check account keys
      await this.provider.account(account.token);
    }

    // By default, there is no config per account
    return [];
  }

  async accountConfigRequest(req: express.Request, res: express.Response) {
    const account: T = await this.provider.getAccount(req.accountSnapshot);
    let config: ConfigItem[] = await this.accountConfig(account);
    for (const item of config) {
      if (item.type === 'SELECT_SINGLE' || item.type === 'SELECT_MULTIPLE') {
        const options = item.options || [];
        options.sort((a, b) => (a.label.toLowerCase() > b.label.toLowerCase() ? 1 : -1));
      }
    }

    if (this.isCurrencySupported) {
      config = config.concat([
        {
          type: 'SELECT_SINGLE',
          name: 'currency',
          displayName: 'Currency',
          helpText:
            'Select the currency symbol that you want to show in the report. If not found and Data Studio support it, please inform us. Be aware, this is not a conversion.',
          options: Object.keys(currencies).map(key => ({
            label: `${key || 'USD'} - ${currencies[key].name} (${currencies[key].symbol})`,
            value: key,
          })),
          parameterControl: {allowOverride: false},
          integrations: {
            ga: false,
          },
        },
      ]);
    }

    // Add dates config
    config = config.concat(
      Object.entries<any>(this.datesConfig).map(([key, {displayName, options}]) => ({
        type: 'SELECT_SINGLE',
        name: 'date_' + key,
        displayName: displayName,
        helpText: displayName,
        integrations: {ga: false},
        options: options.map(({label, value}: any) => ({label, value: value === this.dateColumn ? '' : value})),
      }))
    );

    for (const item of config) {
      if (item.type !== 'INFO_LIST' && item.type !== 'INFO' && !item.parameterControl) {
        item.parameterControl = {allowOverride: true};
      }
    }

    res.json(this.info(account).concat(config));
  }

  parseConfig(oldConfig: S) {
    const config: any = {...oldConfig};

    // Fix key mandatory default value if two keys exist
    if (this.configSecondaryKey) {
      const cmk = this.configMainKey as string;
      if (config[this.configSecondaryKey] && !config[cmk]) {
        config[cmk] = '';
      } else if (!config[this.configSecondaryKey] && config[cmk]) {
        config[this.configSecondaryKey] = '';
      }
    }

    if (this.configSecondaryKey && !config[this.configSecondaryKey]) {
      config[this.configSecondaryKey] = '';
    }

    // Config keys should create a set
    const possibleConfigKeys = [this.configMainKey, this.configSecondaryKey].filter(Boolean) as string[];
    for (const cmk of possibleConfigKeys) {
      if (!(cmk in config)) {
        throw new InvalidConfigRequestError("Missing '" + cmk + "'");
      }
      config[cmk] = new Set(config[cmk].toString().split(','));
    }

    return config;
  }

  getReqConfig(req: express.Request) {
    // For POST requests
    if (req.body && 'config' in req.body) {
      return this.parseConfig(req.body.config);
    }

    // For GET requests
    let config;
    try {
      config = JSON.parse(req.query.config as string);
    } catch (e) {
      throw new BadRequestError('Must include a valid JSON config');
    }

    return this.parseConfig(config);
  }

  getConfigName(account: T, config: any, extended = true): string | null {
    if (!this.configMainKey) {
      return null; // Must be null for connectors with no sub accounts
    }

    return 'UNKNOWN';
  }

  getReqFilters(req: express.Request) {
    // For POST requests
    if (req.body && 'filters' in req.body) {
      return req.body.filters;
    }

    // For GET requests
    return 'filters' in req.query ? JSON.parse(req.query.filters as string) : {};
  }

  // Updates the schema currency fields to be in the account's currency
  accountSchemaCurrency(schema: SchemaItem[], currencyOptions: (string | undefined)[]) {
    const strCurrencies = currencyOptions.filter(Boolean);

    let semanticType: string;
    let semanticGroup = 'CURRENCY';
    if (strCurrencies.length === 0) {
      // default currency USD
      semanticType = 'CURRENCY_USD';
    } else {
      const currencySet = [...new Set(strCurrencies)];
      if (currencySet.length !== 1) {
        // if multi currencies in the selected accounts - don't show a currency symbol
        semanticGroup = 'NUMERIC';
        semanticType = 'NUMBER';
      } else {
        // if only one currency in the selected accounts - use it as the currency symbol
        const currency: string = currencySet[0] as string;
        semanticType = currency in currencies ? `CURRENCY_${currency}` : 'CURRENCY_USD'; // not all currencies supported by DS
      }
    }

    schema.forEach(f => {
      if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
        (f.semantics as any).semanticGroup = semanticGroup;
        (f.semantics as any).semanticType = semanticType;
      }
    });
  }

  async schema(req?: express.Request, forceAdmin = false): Promise<SchemaItem[]> {
    const lang = req
      ? req.query.lang
        ? (req.query.lang as string).split('-')[0].split(' ')[0]
        : DEFAULT_LANG
      : DEFAULT_LANG;
    const isCache = req ? (req.query.nocache ? false : true) : true;
    const isAdmin = (req && req.userSnapshot ? Boolean(req.userSnapshot.get('isAdmin')) : false) || forceAdmin;

    const schema: SchemaItem[] = await this.schemaMaker.getCached(lang, !isAdmin, isCache);

    this.fixSchemaCurrency(schema, req);

    return schema;
  }

  fixSchemaCurrency(schema: SchemaItem[], req?: express.Request) {
    if (req && (req.query.config || req.body.config)) {
      const config = this.getReqConfig(req);

      if (config.currency) {
        schema.forEach(f => {
          if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
            f.semantics.semanticType = `CURRENCY_${config.currency}` as any;
          }
        });
      }
    }
  }

  async schemaRequest(req: express.Request, res: express.Response) {
    let schema = await this.schema(req);
    schema = schema.filter(c => !c.hidden);

    res.json(schema);
  }

  reportTypeFilter(type: S['type'], config: any): ReportFilter | null {
    return null;
  }

  reportRequestParams(req: express.Request): ReportRequestParams {
    if (!req.query.start || !req.query.end || !req.query.fields) {
      throw new BadRequestError('Request must include "start", "end", "fields"');
    }

    const config = this.getReqConfig(req);

    if ('currency' in config) {
      delete config.currency;
    }

    // Date range
    const start = new Date(req.query.start as string);
    let end = new Date(req.query.end as string);
    const now = new Date();
    if (end > now) {
      end = now;
    }

    const fields: Set<string> = new Set((req.query.fields as string).split(','));

    const options = 'options' in req.query ? JSON.parse(req.query.options as string) : {};
    const filters = this.getReqFilters(req);
    const source = 'source' in req.query ? (req.query.source as any) : null;

    return {
      source,
      dateRange: {start, end},
      fields,
      config,
      filters,
      options: {
        ...options,
        aggregate: 'aggregate' in req.query,
        internal: 'internal' in req,
        ignoreUsage: 'ignoreUsage' in req,
      },
    };
  }

  getReportTask(
    req: express.Request,
    report: DataConnectorReport,
    accountId: string,
    organizationId: string
  ): InitialTask {
    report.params.dateRange.exclusive = false;
    return {
      refId: accountId,
      collection: this.tasksCollection,
      type: this.type,
      priority: true,
      subType: 'report',
      query: {organizationId, query: JSON.stringify(req.query), body: JSON.stringify(req.body)},
      dates: report.params.dateRange,
      tracker: this.type + '/report/' + uuid(),
    };
  }

  async getAsyncReportData(asyncId: string): Promise<string> {
    console.log('getAsyncReportData', asyncId);
    const query: GetFilesOptions = {prefix: asyncId, maxResults: 1};
    const [file] = (await tasksBucket.getFiles(query))[0];
    if (!file) {
      throw new CodedError(202, 'Report is not ready yet');
    }
    const content = await tasksBucket.file(file.name).download();
    // The response is stored in the first row of the file content
    // TODO: test a solution where we remove the first and last character, instead of parsing the array
    // TODO: return String(content).trim().slice(1, -1);
    return JSON.stringify(JSON.parse(String(content))[0]);
  }

  // reportSetTimeout(req: express.Request, res: express.Response, next: express.NextFunction) {
  //   // The report should timeout after 60 seconds for apps script sources (Data Studio and Google Sheets)
  //   if (req.query.source && ['google_data_studio', 'google_sheets'].includes(req.query.source as string)) {
  //     res.locals.timeoutId = setTimeout(() => {
  //       try {
  //         throw new CodedError(408, 'Timeout: The request has timed out');
  //       } catch (e) {
  //         next(e);
  //         return;
  //       }
  //     }, 10 * 1000);
  //   }
  // }

  // The timeout was added to prevent the function from keep running after GCP timed out
  async reportRequestHandleTimeout(req: express.Request, res: express.Response, next: express.NextFunction) {
    try {
      await this.reportRequest(req, res, next);
    } finally {
      if (res.locals.timeoutId) {
        clearTimeout(res.locals.timeoutId);
      }
    }
    return;
  }

  async reportRequest(req: express.Request, res: express.Response, next: express.NextFunction) {
    const apiTimeout = 10 * 1000;
    if (req.query.source && ['google_data_studio', 'google_sheets'].includes(req.query.source as string)) {
      // Set the server response timeout for all HTTP requests
      res.setTimeout(apiTimeout, () => {
        let err = new CodedError(504, 'Timeout: The request has timed out');
        next(err);
      });
    }
    // Require an organization-level token for API access
    const urlTokenGeneration = 'https://hub.powermyanalytics.com/organizations?orgRoute=integrations/api';

    if (req.userSnapshot && !req.query.source) {
      throw new BadRequestError(
        'API requests are no longer supported using a user access token. Please create an organization access token here. | ' +
          urlTokenGeneration
      );
    }

    // If a report was initiated, get it from the storage if done
    if (req.query.asyncId) {
      try {
        const data = await this.getAsyncReportData(req.query.asyncId as string);
        res.send(data);
      } catch (e) {
        if (e.code === 202) {
          res.status(e.code).send({message: e.message, asyncId: req.query.asyncId});
        } else {
          throw e;
        }
      }
      return;
    }

    const reportParams = this.reportRequestParams(req);
    const report = new DataConnectorReport(this, reportParams, req.organizationSnapshot, req);
    await report.init(req.accountSnapshot);

    // If report allowed to be asynchronous and some live data is required, make it async
    if ('async' in req.query && report.queries.some(q => q.liveRanges.length > 0)) {
      const task = this.getReportTask(req, report, req.accountSnapshot.id, req.organizationSnapshot.id);
      await this.tasker.create([task]);
      res.send(JSON.stringify({asyncId: task.tracker, executionId: report.executionId}));
      return;
    }

    // This is a bucket implementation to deal with GCF HTTP response limit (10MB). It supported only by this.isBucketsSupported flag, because the solution have some issues, for example Shopify.
    // A better solution would be to use a signed URL solution, but it's not trivial to implement.
    if (this.isBucketsSupported && 'bucket' in req.query) {
      const folderId = 'reports/' + uuid();

      const stream = tasksBucket.file(`${folderId}/data.json`).createWriteStream();
      stream.write('['); // Force JSON array, same as tasker
      for await (const chunk of report.getAsString()) {
        const didWrite = stream.write(chunk);
        if (!didWrite) {
          await new Promise(resolve => stream.once('drain', resolve));
        }
      }
      stream.write(']');
      stream.end();

      res.send(JSON.stringify({bucketPath: folderId, executionId: report.executionId}));
      return;
    }

    for await (const chunk of report.getAsString()) {
      const didWrite = res.write(chunk);
      if (!didWrite) {
        await new Promise(resolve => res.once('drain', resolve));
      }
    }
    res.send();
  }

  /**
   * Can we run a given task currently?
   */
  canRun(task: Task, management: any): boolean {
    if (this.tasksManagementParallelCounter !== null) {
      const counter = management[task.refId] || 0;
      if (counter >= this.tasksManagementParallelCounter) {
        return false;
      }
    }

    if (task.auxiliary && 'async' in task.auxiliary) {
      const waitTime = this.asyncPollingWait * Math.pow(2, task.tries || 0);
      if (task.time + waitTime >= Date.now()) {
        return false;
      }
    }

    return true;
  }

  /**
   * What should happen before a task is executed, locally, in order to evaluate next tasks
   */
  localPreRun(task: Task, management: any, exists = false): void {
    if (this.tasksManagementParallelCounter !== null) {
      if (!management[task.refId]) {
        management[task.refId] = 0;
      }
      management[task.refId]++;
    }
  }

  /**
   * What should happen before a task is executed, to lock other tasks from getting in
   */
  async preRun(task: Task, managerRef: adminTypes.database.Reference): Promise<void> {
    return;
  }

  async runDataTask(task: Task, account: T): Promise<DataResponse> {
    const dataConfig: S = {...task.query, type: task.subType};
    const dates: DateRange = {
      start: new Date(task.dates.start),
      end: new Date(task.dates.end),
      exclusive: task.dates.exclusive,
    };

    if (task.auxiliary) {
      if (task.auxiliary.page) {
        dataConfig.page = task.auxiliary.page;
      }

      if (task.auxiliary.async) {
        const reportStatus = await this.asyncReportStatus(account, dates, dataConfig, task.auxiliary.async);
        if (reportStatus instanceof DataResponse) {
          return reportStatus;
        }
        if (!reportStatus) {
          throw new TryAgainSoonError('Report is not ready yet');
        }

        return this.asyncReportData(account, dates, dataConfig, task.auxiliary.async, reportStatus);
      }
    }

    return this.reportData(account, dates, dataConfig);
  }

  mutateTask(task: Task, extra: ComplexDataResponse): Task {
    const newTask = cloneDeep(task);
    newTask.auxiliary = newTask.auxiliary || {};
    if (extra instanceof AsyncComplexResponse) {
      newTask.auxiliary.async = extra.data;
    } else if (extra instanceof PaginationComplexResponse) {
      newTask.auxiliary.page = extra.page;
      delete newTask.failed; // reset failed counter for the next page
    } else if (extra instanceof DateSplitComplexResponse) {
      newTask.dates = {
        start: toShortISO(extra.start),
        end: toShortISO(extra.end),
        exclusive: newTask.dates.exclusive || false,
      };
      if (extra.resetAsync) {
        delete newTask.auxiliary;
      }
    } else {
      throw new UnrecoverableError('Unhandled async response type');
    }

    return newTask;
  }

  async runConfigTask(task: Task, account: T) {
    try {
      await this.accountConfig(account, true);
    } catch (e) {
      // If authorization error in config, don't run any future tasks until user logs in
      if (e instanceof AuthorizationError) {
        await this.provider.lostAccountCredentials(account, e.message);
      } else {
        throw e;
      }
    }
    return [];
  }

  async runCoverageTask(task: Task, account: T) {
    const tasks = await getMissingCoverageTasks(this, [account]);
    if (tasks.length > 0) {
      await this.tasker.create(tasks, true);
    }
    return [];
  }

  async runReportTask(task: Task) {
    const accountSnapshot = await accountsService.accountRef(task.refId).get();
    const organizationSnapshot = await organizationsService.organizationRef(task.query.organizationId).get();

    const reportParams = this.reportRequestParams({
      query: JSON.parse(task.query.query),
      body: JSON.parse(task.query.body),
    } as any);
    const report = new DataConnectorReport(this, reportParams, organizationSnapshot);
    await report.init(accountSnapshot);

    const response = (await report.get()) as ReportResponse;
    return new DataResponse([response]);
  }

  async runSync(task: Task, waitTime = 0): Promise<void> {
    try {
      const newTasks = await this.run(task);
      await wait(waitTime);
      await Promise.all(newTasks.map(t => this.runSync(t, waitTime)));
    } catch (e) {
      if (e.temporary) {
        await wait(waitTime);
        await this.runSync(task, waitTime);
      } else {
        throw e;
      }
    }
  }

  calcChunkDateRange(type: string, data: Dictionary[]): DateRange {
    if (!this.dateRangeInvariant.has(type) && type !== 'report') {
      const dates = data.map(d => new Date(d[this.dateColumn]).getTime());
      return {
        start: new Date(dates.reduce((a, b) => Math.min(a, b), Infinity)), // Min date - Math.min causes call stack exceeded
        end: new Date(dates.reduce((a, b) => Math.max(a, b), -Infinity)), // Max date - Math.max causes call stack exceeded
      };
    } else {
      return {
        start: new Date(0),
        end: new Date(Date.now() + dayTime),
      };
    }
  }

  /**
   * Run a single task
   */
  async run(task: Task): Promise<Task[]> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError("Reference for task doesn't exist");
    }

    let account: T;
    try {
      account = await this.provider.getAccount(snapshot);
    } catch (e) {
      if (e instanceof AuthorizationError) {
        await this.provider.lostAccountCredentials(snapshot.data() as T, e.message);
        return [];
      } else {
        throw e;
      }
    }

    if (task.subType === 'config') {
      return this.runConfigTask(task, account);
    }

    if (task.subType === 'coverage') {
      return this.runCoverageTask(task, account);
    }

    console.log('[Memory] before run data', currentTotalMemory());
    const report = task.subType === 'report' ? await this.runReportTask(task) : await this.runDataTask(task, account);
    console.log('[Memory] after run data', currentTotalMemory());

    const isIterableData = isIterable(report.data);
    const reportData: Dictionary<any[]> = isIterableData ? {'': report.data} : report.data;

    for (const [type, data] of Object.entries(reportData)) {
      const now = new Date();

      console.log('Saving data to file', currentTotalMemory());
      const chunks = chunkArrayIterator(data, 10000);
      for (const fullChunk of chunks) {
        console.log('Saving data to file');

        const subType = task.subType as S['type'];
        const subTypes =
          isIterableData && subType in this.childTables ? (this.childTables[subType] as S['type'][]) : [type];

        for (const subType of subTypes) {
          const chunkBasePath = subType === '' ? task.tracker : task.tracker + '/' + subType;
          let chunk = isIterableData && subType !== '' ? fullChunk.map(d => d[subType]) : fullChunk;
          chunk = chunk.filter(Boolean); // remove empty child table rows

          if (this.tasksIncludeQuery) {
            chunk.forEach(d => Object.assign(d, task.query));
          }
          chunk.forEach(d => (d.dataFreshness = now)); // Add freshness date

          const chunkDateRange: DateRange = this.calcChunkDateRange(task.subType, chunk);
          const metadata: Dictionary<string> = {
            start: chunkDateRange.start.toISOString(),
            end: chunkDateRange.end.toISOString(),
          };

          if (chunk.length > 0) {
            // Save data to file
            console.log('Saving chunk', currentTotalMemory());
            const strChunkPtr = {str: JSON.stringify(chunk)};
            const chunkId = this.calcChunkId(task.subType, chunk, strChunkPtr);

            const file = tasksBucket.file(chunkBasePath + '/' + chunkId + '.json');
            await file.save(strChunkPtr.str, {gzip: true, metadata: {metadata}});
          }
        }
      }
    }

    return report.extras.map(e => this.mutateTask(task, e));
  }

  calcChunkId(type: string, chunk: Dictionary[], strChunkPtr: {str: string}): string | null {
    // Lifetime tasks have chunk ID by lifetime keys
    if (type in this.lifetimeReporting) {
      const keys = this.lifetimeReporting[type][1];
      const flatChunk = chunk.map(c => flatten(c));
      const keysValue = keys.map(k => flatChunk.map(c => c[k]));
      return md5(JSON.stringify(keysValue));
    }

    // Otherwise, hash entire chunk str
    return md5(strChunkPtr.str);
  }

  /**
   * What should happen after a task is executed, to free the tasks lock, or insert to database
   */
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker !== null || !task.tracker) {
      return [];
    }

    if (task.subType === 'report') {
      // Specific case for report tasks, as they don't have a database task to run
      // Update the jobs log for a finished job
      const jobLogEntry = new SystemLogEntry(sql, 'jobs');
      jobLogEntry.insertId = task.jobId;
      await jobLogEntry.update({finishDate: mysqlDate(new Date()), status: 'succeeded'});
      return [];
    }

    if (task.collection !== 'accounts') {
      throw new Error('Only run DB tasks for accounts');
    }
    const account = await accountsService.accountRef(task.refId).get();
    const accountOrgs: admin.firestore.DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = organizations.filter(o => o.get('sqlDatabase')).map((o: any) => o.id);
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    const dbTask = (t: Task, orgId: string) => {
      const dbT: Partial<Task> = {
        type: 'db',
        dates: t.dates,
        priority: true,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: t.tracker + '/db',
      };
      if (orgId) {
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT;
    };

    // If child tables, make DB task per table
    if (task.subType in this.childTables) {
      const childTables = this.childTables[task.subType as S['type']] as S['type'][];
      return flatArrayList(
        dbs.map(db =>
          childTables.map(c => {
            const fakeTask = {...task, subType: c, tracker: task.tracker + '/' + c};
            return dbTask(fakeTask, db);
          })
        )
      );
    }

    return dbs.map(db => dbTask(task, db));
  }

  async formatReportData(data: Dictionary[], account?: ProviderAccountDocument, config?: any): Promise<Dictionary[]> {
    return data;
  }

  async augmentReportData(
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot,
    accountSnapshot: FirebaseFirestore.DocumentSnapshot,
    dateRange: DateRange,
    fields: Set<string>,
    config: any,
    mainData: Dictionary[]
  ): Promise<Dictionary[]> {
    return mainData;
  }

  // Use in places that already migrated to v4 (disable queries for migrated connectors)
  migratedQueries(account: T, dateRange?: DateRange) {
    return this.queries(account, dateRange);
  }

  // What tasks exist for this connector
  queries(account: T, dateRange?: DateRange): TypedDictionary<S['type'], Omit<S, keyof ReportDataConfig>[]> {
    if (this.configMainKey) {
      throw new Error('Queries must be overwritten when configMainKey is set');
    }

    const configs = [{[this.mainKey]: account.id}];

    const tasks: TypedDictionary<S['type'], any[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  // What reports exist for this connector
  async reportQueries(
    account: T,
    dateRange?: DateRange
  ): Promise<TypedDictionary<S['type'], Omit<S, keyof ReportDataConfig>[]>> {
    if (dateRange) {
      return this.queries(account, dateRange);
    } else {
      return this.queries(account);
    }
  }

  getSingleTask(account: T, dateRange: DateRange<string>, subType: string, query: any): InitialTask {
    // dateRange should be immutable
    const dates: DateRange = {
      start: new Date(dateRange.start),
      end: new Date(dateRange.end),
    };

    if (this.dateRangeExclusive.has(subType)) {
      dates.exclusive = true;
      dates.end.setDate(dates.end.getDate() + 1);
    } else {
      dates.exclusive = false;
    }

    // If the date range doesn't matter, set it to today
    if (this.dateRangeInvariant.has(subType)) {
      // || subType in this.lifetimeReporting) {
      dates.end = dates.start = new Date();
    }

    // If every day we have the same number of days, override
    if (subType in this.overrideQueryDays) {
      dates.start = new Date(dates.end.getTime() - this.overrideQueryDays[subType] * dayTime);
    }

    return {
      refId: this.tasksCollection === 'accounts' ? this.provider.id(account) : account.id,
      collection: this.tasksCollection,
      type: this.type,
      priority: false,
      subType,
      query,
      dates,
      tracker: this.type + '/' + subType + '/' + uuid(),
    };
  }

  /**
   * What is the config task for a given account
   */
  getConfigTask(account: T, priority = false): InitialTask {
    const now = new Date();

    return {
      refId: this.provider.id(account),
      collection: 'accounts',
      type: this.type,
      priority,
      subType: 'config',
      query: {},
      dates: {start: now, end: now, exclusive: false},
    };
  }

  getCoverageTask(account: T, priority = true): InitialTask {
    const now = new Date();

    return {
      refId: this.provider.id(account),
      collection: 'accounts',
      type: this.type,
      priority,
      subType: 'coverage',
      query: {},
      dates: {start: now, end: now, exclusive: false},
    };
  }

  /**
   * What are the tasks for a given account
   */
  getAccountTasks(
    account: T,
    dateRange: DateRange<string>,
    queries: TypedDictionary<S['type'], Omit<S, keyof ReportDataConfig>[]>,
    isUsage = true
  ): InitialTask[] {
    // Remove don't fetch types
    this.dontFetch.forEach(type => delete queries[type]);

    // Account usage
    let isQueryUsed = (query: Dictionary) => true;
    if (isUsage) {
      const usage: Dictionary<string> = account.usage && this.type in account.usage ? account.usage[this.type] : {};
      if (Object.keys(usage).length === 0) {
        return [];
      }

      isQueryUsed = (query: Dictionary): boolean => {
        if (!account.organizations) {
          return false;
        }
        // For connectors with a main key
        if (this.configMainKey) {
          if (!query[this.configMainKey]) {
            // console.error(this.configMainKey, 'missing in queries', this.type);
            return true; // TODO get this working for google my business account level
          } else if (escapeDBString(query[this.configMainKey]) in usage) {
            return true;
          }
        }

        // For connectors where only the main account is used
        return escapeDBString(account.id) in usage;
      };
    }

    const tasks: InitialTask[][] = Object.entries(queries)
      .map(([key, values]): [S['type'], Omit<S, keyof ReportDataConfig>[]] => [
        key,
        (values as any[]).filter(isQueryUsed),
      ])
      .map(([key, values]) => values.map(value => this.getSingleTask(account, dateRange, key, value)));

    const flatTasks = flatArrayList(tasks);

    if (!this.dateRangeSensitive) {
      return flatTasks;
    }

    // Split tasks by their maximum date sensitivity
    const splitTasks: InitialTask[] = [];
    flatTasks.forEach(task => {
      const secondaryKey = this.dateRangeSensitiveSecondaryKey;
      const secondaryValue = secondaryKey ? task.query[secondaryKey] : undefined;
      splitDateRange(task.dates, this.dateRangeSensitive, task.subType, secondaryValue).forEach(dates =>
        splitTasks.push({...task, dates})
      );
    });

    return splitTasks;
  }

  /**
   * What tasks should run at a given time offset?
   */
  async getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]> {
    let accounts: T[] = [];
    if (refId) {
      const accountSnapshot = await accountsService.accountRef(refId).get();
      if (accountSnapshot.exists) {
        const account = accountSnapshot.data() as T;
        if (account.type === this.provider.type) {
          accounts = [account];
        }
      }
    } else {
      accounts = (await accountsService.listByProvider(this.provider.type)) as T[];
      console.log('Got all accounts', currentTotalMemory(), accounts.length);
    }

    // Filter out accounts not belonging to any active organization
    accounts = accounts.filter(
      a =>
        a.organizations &&
        a.organizations.length > 0 &&
        a.organizations.map(org => org.id).some(id => organizations.has(id))
    );

    accounts = accounts.filter(account => !account.token.invalid || this.provider.type === 'facebook'); // TODO remove specific rule

    const configOffset = 22 * 60;
    const coverageOffset = 16 * 60;

    const configAccounts = [];
    const coverageAccounts = [];
    let reportAccounts = [];

    // Filter out accounts that have a different time zone and the time is not timeOffset
    for (const account of accounts) {
      let offset = timeOffset;
      if (account.timezone) {
        offset = dayOffset(moment().tz(account.timezone).hours());
      }
      if (timeOffset === null || (offset as number) in this.taskTimes) {
        reportAccounts.push(account);
      }
      if (offset == configOffset || (timeOffset === null && subType === 'config')) {
        configAccounts.push(account);
      }
      if (offset == coverageOffset) {
        coverageAccounts.push(account);
      }
    }
    console.log('filtered accounts', {config: configAccounts.length, report: reportAccounts.length});

    let configTasks: InitialTask[] = [];
    if (!this.isV4Migrated) {
      // disable config tasks for v4 migrated connectors
      configTasks = configAccounts.map(account => this.getConfigTask(account));
    }

    const coverageTasks = coverageAccounts.map(account => this.getCoverageTask(account));

    // Filter out accounts that have no usage, for no config tasks
    reportAccounts = reportAccounts.filter(a => (a.usage && Object.keys(a.usage).length > 0) || !isUsage);

    const defaultDateRange = Tasker.taskDateRange(days, from, this.minTaskDays);
    const allTasks: InitialTask[][] = reportAccounts.map((account, index) => {
      const dateRange = account.timezone
        ? Tasker.taskDateRange(days, from, this.minTaskDays, account.timezone)
        : defaultDateRange;

      const queries = this.migratedQueries(account);

      if (index % 500 === 0) {
        console.log('getAccountTasks', currentTotalMemory());
      }

      return this.getAccountTasks(account, dateRange, queries, isUsage);
    });

    const reportTasks = flatArrayList(allTasks);
    if (timeOffset !== null && timeOffset in this.taskTimes) {
      const taskTypes = this.taskTimes[timeOffset];
      if (taskTypes !== null) {
        return reportTasks.filter(task => !task.subType || taskTypes.has(task.subType));
      }
    }

    return reportTasks.concat(configTasks).concat(coverageTasks);
  }

  exportConfig(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(pageViewMiddleware(this.type, 'config', 'Config ' + this.title)); // Track Page View
    app.use(accountMiddleware); // Validate account
    app.get('/', this.accountConfigRequest.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exportSchemaApp() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(optionalMiddleware(anyAuthMiddleware)); // Add authorization if exists
    app.use(optionalMiddleware(organizationMiddleware)); // Add organization if exists
    app.use(optionalMiddleware(accountMiddleware)); // Add account if exists
    app.use(pageViewMiddleware(this.type, 'schema', 'Schema ' + this.title)); // Track Page View
    app.get('/', this.schemaRequest.bind(this));
    app.post('/', this.schemaRequest.bind(this));
    app.use(errorMiddleware); // Handle errors

    return app;
  }

  exportSchema(runTimeOpts: functions.RuntimeOptions) {
    return functions.runWith(runTimeOpts).https.onRequest(this.exportSchemaApp());
  }

  exportReportApp() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(compression({memLevel: 6})); // Compress the report output, firebase only allows 10MB
    app.use(anyAuthMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    // app.use(pageViewMiddleware(this.type, 'report', 'Report ' + this.title)); // Track Page View
    app.use(accountMiddleware); // Validate account
    app.get('/', this.reportRequestHandleTimeout.bind(this));
    app.post('/', this.reportRequestHandleTimeout.bind(this));
    app.use(errorMiddleware); // Handle errors

    return app;
  }

  exportReport(runTimeOpts: functions.RuntimeOptions) {
    const opts: functions.RuntimeOptions = {
      ...runTimeOpts,
      timeoutSeconds: 540,
      memory: '4GB',
      secrets: ['INTERNAL_ROUTING_KEY'],
    };

    return functions.runWith(opts).https.onRequest(this.exportReportApp());
  }

  exports(runTimeOpts: functions.RuntimeOptions): {[key: string]: any} {
    return {
      config: this.exportConfig(runTimeOpts),
      schema: this.exportSchema(runTimeOpts),
      report: this.exportReport(runTimeOpts),
      template: this.templateTester.exports(runTimeOpts),
    };
  }
}

export abstract class MigratedDataConnector<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>,
  S extends ReportDataConfig = ReportDataConfig
> extends DataConnector<T, R, S> {
  isV4Migrated = true;

  handleRequest(req: express.Request, res: express.Response, type: string) {
    console.warn('SHOULD NEVER SEND REQUESTS HERE. PLEASE INVESTIGATE');

    const baseUrl = `${functionsURL}connectors-${this.type}-http/`;
    const redirectUrl = `${baseUrl}${type}?${new URLSearchParams(req.query as any)}`;
    console.log('redirecting to', redirectUrl);

    res.redirect(307, redirectUrl); // must be 307 to preserve the body
  }

  exportConfig(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.get('/', (req, res) => {
      this.handleRequest(req, res, 'config');
    });
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exportSchema(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.get('/', (req, res) => {
      this.handleRequest(req, res, 'schema');
    });
    app.post('/', (req, res) => {
      this.handleRequest(req, res, 'schema');
    });
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exportReportApp() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.get('/', (req, res) => {
      this.handleRequest(req, res, 'report');
    });
    app.post('/', (req, res) => {
      this.handleRequest(req, res, 'report');
    });
    app.use(errorMiddleware); // Handle errors

    return app;
  }

  exportReport(runTimeOpts: functions.RuntimeOptions) {
    const opts: functions.RuntimeOptions = {
      ...runTimeOpts,
      timeoutSeconds: 60,
      memory: '256MB',
    };

    return functions.runWith(opts).https.onRequest(this.exportReportApp());
  }

  migratedQueries(account: T, dateRange?: DateRange) {
    return {};
  }
}
