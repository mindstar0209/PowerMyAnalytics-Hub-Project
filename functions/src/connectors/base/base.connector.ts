import {InitialTask, Task, Tasker, TaskManager} from '../../background/tasker/tasker';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {wait} from '../../../../shared/utils/wait/wait';
import {ConnectorOAuthProvider} from './base.oauth';
import {OrganizationConnection} from '../../../../shared/types/organization';
import {ProviderAccountDocument} from './account.document';
import {ConfigItem} from '../../../../shared/types/connector';
import * as express from 'express';
import * as compression from 'compression';
import * as cors from 'cors';
import {anyAuthMiddleware, optionalAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware} from '../../http/middlewares/organization.middleware';
import * as functions from 'firebase-functions';
import {accountMiddleware} from '../../http/middlewares/account.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import * as admin from 'firebase-admin';
import {AccountsService} from '../../services/accounts.service';
import {dayTime, hourTime, toShortISO} from '../../../../shared/utils/date/date';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {cachedMethod} from '../../utils/cached-method/cached-method';
import {createSchema, DEFAULT_LANG, SchemaItem} from '../../utils/schema-maker/schema-maker';
import {BadRequestError, InvalidConfigRequestError, ServerError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import {DataConnectorReport, ReportRequestParams} from './base.connector.report';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {AsyncComplexResponse, complexDataResponse, DataResponse, DateSplitComplexResponse, PaginationComplexResponse} from './data-response/data-response';
import * as uuid from 'uuid/v4';
import {cloneDeep} from 'lodash';
import {tasksBucket} from '../../../firebase';
import {DataConnectorTemplateTester} from './base.connector.template-tester';
import {escapeDBString} from '../../utils/escape-db-string/escape-db-string';
import {ConnectorColor} from '../../../../shared/interfaces/connector-color';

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

export interface ExtraTablesJoin {
  [key: string]: {
    keys: string[],
    extra?: ExtraTablesJoin
  }
}

export interface ReportDataConfig {
  type: string;
  fields?: string[];
  page?: any;
}

export interface DataStudioConfig {
  appsScriptId: string;
  deploymentId: string;
  templateId: string;
}

export abstract class DataConnector<T extends ProviderAccountDocument = ProviderAccountDocument, R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>, S extends ReportDataConfig = ReportDataConfig> implements TaskManager {
  // Connector Metadata
  readonly title: string = this.provider.title; // Title of the connector (e.g. Facebook Ads)
  color: ConnectorColor = this.provider.color;
  logoName: string = this.provider.logoName;
  public readonly dataStudioType: string = this.type; // Type for data studio, for connectors like instagram_ads

  readonly configMainKey?: string; // What is the main field in the config
  readonly mainKey: string = 'account_id';
  readonly dateColumn: string = 'date';

  protected readonly tasksCollection: string = 'accounts';

  readonly lifetimeReporting: Dictionary<[S['type'], string[]]> = {}; // What table, what is the travel key, and what are the table's unique keys
  readonly noOverride: Set<S['type']> = new Set(); // Do not delete from DB if nothing was found

  readonly tasksIncludeQuery: boolean = true; // Do we include the query in the DB or not

  readonly dontFetch: Set<S['type']> = new Set(); // Is there anything we don't want to cache?
  readonly dateRangeSensitive: boolean | number | object = 62; // Maximum gap in a single task
  readonly dateRangeInvariant: Set<S['type']> = new Set(); // Doesn't matter what date range is given
  readonly dateRangeExclusive: Set<S['type']> = new Set(); // Reports that use exclusive date range (doesn't include last day)
  readonly overrideQueryDays: Dictionary<number> = {}; // In days, what is the default we want to query a specific type

  readonly firstCronDays: number = 31;
  protected readonly minTaskDays: number = 2;

  tablesPriority: string[] = []; // Left-to-right priority of table to fetch from, given fields exist in multiple tables
  tablesJoin: Dictionary<ExtraTablesJoin> = {}; // An object, keyed with the MAIN report table, valued with another object keyed with the OTHER tables, valued with an array of join keys

  readonly asyncPollingWait: number = 2000; // For asynchronous tasks, how long to wait between polling

  readonly googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig; // Mapping of fields for Google Analytics Imports

  abstract readonly dataStudioConfig: DataStudioConfig;

  readonly reportTypes: S['type'][] = [];

  readonly templateTester: DataConnectorTemplateTester = new DataConnectorTemplateTester(this);

  protected constructor(public type: string, public provider: R) {
  }


  // Get data live from the connector for a given account
  abstract async reportData(account: T, dateRange: DateRange, config: S): Promise<DataResponse>;

  // Check if asynchronous report detailed in `reportInfo` is ready
  async asyncReportStatus(account: T, dateRange: DateRange, config: S, reportInfo: any): Promise<any> {
    return this.provider.asyncReportStatus(account, dateRange, config, reportInfo);
  }

  // Download the asynchronous report detailed in `reportInfo` and `reportStatus`
  async asyncReportData(account: T, dateRange: DateRange, config: S, reportInfo: any, reportStatus: any): Promise<DataResponse> {
    return this.provider.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // In the case where data is asynchronous
  async syncAsyncReportData(account_: T, dateRange: DateRange, config: S, reportInfo: any): Promise<DataResponse> {
    let reportStatus: any, account: T;
    do {
      await wait(this.asyncPollingWait);
      console.info('Polling report', reportInfo);

      account = await this.provider.getAccountByData(account_); // Refresh token if needed
      reportStatus = await this.asyncReportStatus(account, dateRange, config, reportInfo);
    } while (!reportStatus);

    console.info('Getting Report Data', reportStatus);
    account = await this.provider.getAccountByData(account); // Refresh token if needed
    return this.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // Synchronize the process of asynchronous report by creating the report, polling its status, and finally downloading it
  async syncData(account: T, dateRange: DateRange, config: S, asyncData?: any): Promise<any[]> {
    const report: DataResponse = asyncData ?
      await this.syncAsyncReportData(account, dateRange, config, asyncData) :
      await this.reportData(account, dateRange, config);

    // For debugging help
    if (Array.isArray(report)) {
      throw new UnrecoverableError('reportData returned an array');
    }

    if (report.extras.length === 0) {
      return report.data;
    }

    const extraData: any[][] = await Promise.all(report.extras.map(async extra => {
      if (extra instanceof AsyncComplexResponse) {
        return this.syncData(account, dateRange, config, extra.data);
      } else if (extra instanceof PaginationComplexResponse) {
        return this.syncData(account, dateRange, {...config, page: extra.page}, asyncData);
      } else {
        throw new ServerError('Unhandled async response type');
      }
    }));

    return report.data.concat(...extraData);
  }

  // Some information regarding the accounts the user has connected with a given organization
  info(connections: OrganizationConnection[]) {
    const paragraphs = [
      `Data Studio connectors can currently only handle queries that take less than 6 minutes to run, so we cache your latest data daily! If you specify a date range not covered by the data we cache, we trigger a live data request that relies on the 3rd-party APIs availability.`,
      `Logged into ${this.title} with ${connections.length} user accounts: ${connections.map(c => c.data.displayName + ` (${c.data.email})`).join(', ')}.`,
      // `To add more/manage ${this.title} user accounts, visit ${this.provider.redirectUri}.`
    ];

    return paragraphs.map(p => ({type: 'INFO', name: 'info', text: p}));
  }

  // Get parameters for interface config for an account
  async accountConfig(account: T): Promise<ConfigItem[]> {
    // By default, there is no config per account
    return [];
  }

  async accountConfigRequest(req: express.Request, res: express.Response) {
    const account: T = await this.provider.getAccount(req.accountSnapshot);
    const config: ConfigItem[] = await this.accountConfig(account);

    for (const item of config) {
      switch (item.type) {
        case 'SELECT_SINGLE':
          const options = item.options || [];
          options.sort((a, b) => a.label.toLowerCase() > b.label.toLowerCase() ? 1 : -1);
          break;
      }
      if (item.type !== 'INFO_LIST' && item.type !== 'INFO') {
        item.parameterControl = {allowOverride: true};
      }
    }

    res.json(config);
  }

  getReqConfig(req: express.Request) {
    let config;

    try {
      config = JSON.parse(req.query.config);
    } catch (e) {
      throw new BadRequestError('Must include a valid JSON config');
    }

    if (this.configMainKey && !(this.configMainKey in config)) {
      throw new InvalidConfigRequestError('Missing \'' + this.configMainKey + '\'');
    }

    return config;
  }

  async schema(req?: express.Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const lang = req ? (req.query.lang ? req.query.lang.split('-')[0].split(' ')[0] : DEFAULT_LANG) : DEFAULT_LANG;
    return cachedMethod<SchemaItem[]>(this.type + '-schema-' + lang, async () => createSchema(this, lang), ttl);
  }

  async schemaRequest(req: express.Request, res: express.Response) {
    // Validate sent config
    if (req.query.config) {
      this.getReqConfig(req);
    }

    res.json(await this.schema(req));
  }

  reportRequestParams(req: express.Request): ReportRequestParams {
    if (!req.query.start || !req.query.end || !req.query.fields) {
      throw new BadRequestError('Request must include "start", "end", "fields"');
    }

    const config = this.getReqConfig(req);

    // Date range
    const start = new Date(req.query.start);
    let end = new Date(req.query.end);
    const now = new Date();
    if (end > now) {
      end = now;
    }

    const fields: Set<string> = new Set(req.query.fields.split(','));

    return {
      dateRange: {start, end},
      fields,
      config,
      options: {} // TODO options
    };
  }

  async reportRequest(req: express.Request, res: express.Response) {
    console.info('Reproduce', {url: req.url, authorization: req.headers.authorization});
    const report = new DataConnectorReport(this, this.reportRequestParams(req), req.organizationSnapshot, req);
    await report.init(req.accountSnapshot);
    const json = await report.get();
    res.send(JSON.stringify(json));
  }

  /**
   * Can we run a given task currently?
   */
  async canRun(task: Task, managerRef: admin.database.Reference): Promise<boolean> {
    return true;
  }

  /**
   * What should happen before a task is executed, to lock other tasks from getting in
   */
  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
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
        if (!reportStatus) {
          throw new TryAgainSoonError('Report is not ready yet')
        }

        return await this.asyncReportData(account, dates, dataConfig, task.auxiliary.async, reportStatus);
      }
    }

    return await this.reportData(account, dates, dataConfig);
  }

  mutateTask(task: Task, extra: complexDataResponse): Task {
    const newTask = cloneDeep(task);
    newTask.auxiliary = newTask.auxiliary || {};
    if (extra instanceof AsyncComplexResponse) {
      newTask.auxiliary.async = extra.data;
    } else if (extra instanceof PaginationComplexResponse) {
      newTask.auxiliary.page = extra.page;
    } else if (extra instanceof DateSplitComplexResponse) {
      newTask.dates = {
        start: toShortISO(extra.start),
        end: toShortISO(extra.end),
        exclusive: newTask.dates.exclusive || false,
      };
    } else {
      throw new UnrecoverableError('Unhandled async response type');
    }

    return newTask;
  }

  /**
   * Run a single task
   */
  async run(task: Task): Promise<Task[]> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }

    const account: T = await this.provider.getAccount(snapshot);

    if (task.subType === 'config') {
      await this.accountConfig(account);
      return [];
    }

    const report = await this.runDataTask(task, account);
    if (report.data.length > 0) {
      const data = report.data;
      if (this.tasksIncludeQuery) {
        data.forEach(d => Object.assign(d, task.query));
      }

      // Add freshness date
      const now = new Date();
      data.forEach(d => d.dataFreshness = now);

      // Save data to file
      const file = tasksBucket.file(task.tracker + '/' + uuid() + '.json');
      await file.save(JSON.stringify(data), {gzip: true});
    }

    return report.extras.map(e => this.mutateTask(task, e))
  }

  /**
   * What should happen after a task is executed, to free the tasks lock, or insert to database
   */
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number) {
    if (tracker === null && task.tracker) {
      return [{
        type: 'db',
        dates: task.dates,
        priority: true,
        query: task,
      }]
    }
    return [];
  }

  // What tasks exist for this connector
  async queries(account: T): Promise<TypedDictionary<S['type'], Omit<S, keyof ReportDataConfig>[]>> {
    if (this.configMainKey) {
      throw new Error('Queries must be overwritten when configMainKey is set')
    }

    const configs = [{[this.mainKey]: account.id}];

    const tasks: TypedDictionary<S['type'], any[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  async getSingleTask(account: T, dateRange: DateRange, subType: string, query: any): Promise<InitialTask> {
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
      dates.start = dates.end;
    }

    // If every day we have the same number of days, override
    if (subType in this.overrideQueryDays) {
      dates.start = new Date(dates.end.getTime() - this.overrideQueryDays[subType] * dayTime);
    }

    return {
      refId: this.provider.id(account),
      collection: this.tasksCollection,
      type: this.type,
      priority: false,
      subType,
      query,
      dates,
      waitTime: this.asyncPollingWait,
      tracker: this.type + '/' + subType + '/' + uuid()
    }
  }

  // async profileChange(change, context) {
  //   if (!change.after.exists()) {
  //     return null;
  //   }
  //
  //   console.log('Event', change.before.exists() ? 'Created' : 'Updated');
  //   console.log('userKey', context.params.userKey);
  //   console.log('accountId', context.params.accountId);
  //
  //   const tasks = {};
  //
  //   // If this is the creation of the profile
  //   if (!change.before.exists()) {
  //     // Config task:
  //     tasks[['-new', this.serviceName, 'config', context.params.accountId].join('-')] = {
  //       userKey: context.params.userKey,
  //       accountId: context.params.accountId,
  //       type: this.serviceName,
  //       subType: 'config'
  //     }
  //   }
  //
  //   // In any case, check if there are any new tasks to run, from this change.
  //   const beforeQueries = this.queries(change.before.exists() ? change.before.val() : {});
  //   const afterQueries = this.queries(change.after.val());
  //
  //   const queryKey = (obj) => Object.keys(obj).map(k => obj[k]).join('@@');
  //
  //   Object.keys(afterQueries).forEach(type => {
  //     if (this.dontFetch.has(type)) {
  //       return;
  //     }
  //     const beforeTasks = new Set();
  //     if (type in beforeQueries) {
  //       beforeQueries[type].forEach(q => beforeTasks.add(queryKey(q)));
  //     }
  //     afterQueries[type].forEach(q => {
  //       const k = queryKey(q);
  //       if (!beforeTasks.has(k)) {
  //         tasks[['-new', this.serviceName, type, md5(k)].join('-')] = {
  //           userKey: context.params.userKey,
  //           accountId: context.params.accountId,
  //           type: this.serviceName,
  //           subType: type,
  //           query: q
  //         }
  //       }
  //     });
  //   });
  //
  //   return this.privateTasker.createTasks(tasks, this.first_cron_days);
  // }

  /**
   * What is the config task for a given account
   */
  getConfigTask(account: T): InitialTask {
    const now = new Date();

    return {
      refId: this.provider.id(account),
      collection: 'accounts',
      type: this.type,
      priority: false,
      subType: 'config',
      query: {},
      dates: {start: now, end: now, exclusive: false}
    }
  }

  /**
   * What are the tasks for a given account
   */
  async getAccountTasks(account: T, dateRange: DateRange, isUsage: boolean = true): Promise<InitialTask[]> {
    const queries = await this.queries(account);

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
        // For connectors with a main key
        if (this.configMainKey) {
          if (!query[this.configMainKey]) {
            console.error(this.configMainKey, 'missing in queries', this.type);
          } else if (escapeDBString(query[this.configMainKey]) in usage) {
            return true;
          }
        }

        // For connectors where only the main account is used
        return escapeDBString(account.id) in usage;
      };
    }

    const getTasks: Promise<InitialTask>[] = Object.entries(queries)
      .map(([key, values]): [S['type'], Omit<S, keyof ReportDataConfig>[]] => [key, (values as any[]).filter(isQueryUsed)])
      .map(([key, values]) => values.map(value => this.getSingleTask(account, dateRange, key, value)))
      .reduce((a, b) => a.concat(b), []);

    const tasks = await Promise.all(getTasks);

    if (!this.dateRangeSensitive) {
      return tasks;
    }

    // Split tasks by their maximum date sensitivity
    const splitTasks: InitialTask[] = [];
    tasks.forEach(task => {
      splitDateRange(task.dates, this.dateRangeSensitive, task.subType)
        .forEach(dates => splitTasks.push({...task, dates}))
    });

    return splitTasks;
  }

  /**
   * What tasks should run at a given time offset?
   */
  async getTasks(timeOffset: number | null, days?: number, subType?: string): Promise<InitialTask[]> {
    const configOffset = 22 * 60;

    if (timeOffset !== 0 && timeOffset !== configOffset && timeOffset !== null) {
      return [];
    }

    const accounts: T[] = await AccountsService.listByProvider(this.provider.type) as T[];

    // Run config tasks 10pm
    if (timeOffset === configOffset || subType === 'config') {
      return accounts.map(account => this.getConfigTask(account))
    }

    const dateRange = Tasker.taskDateRange(days, this.minTaskDays);

    const allTasks: InitialTask[][] = await Promise.all(accounts.map(account => this.getAccountTasks(account, dateRange)));

    return allTasks.reduce((a, b) => a.concat(b), []);
  }


  exportConfig() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(pageViewMiddleware(this.type + '/config', 'Config ' + this.title)); // Track Page View
    app.use(accountMiddleware); // Validate account
    app.get('/', this.accountConfigRequest.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportSchema() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(optionalAuthMiddleware);  // Add authorization if exists
    app.use(pageViewMiddleware(this.type + '/schema', 'Schema ' + this.title)); // Track Page View
    app.get('/', this.schemaRequest.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportReportApp() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(compression()); // Compress the report output
    app.use(anyAuthMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(pageViewMiddleware(this.type + '/report', 'Report ' + this.title)); // Track Page View
    app.use(accountMiddleware); // Validate account
    app.get('/', this.reportRequest.bind(this));
    app.use(errorMiddleware); // Handle errors

    return app;
  }

  exportReport() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 300,
      memory: '2GB'
    };

    return functions.runWith(opts).https.onRequest(this.exportReportApp())
  }


  exports(): { [key: string]: any } {
    return {
      config: this.exportConfig(),
      schema: this.exportSchema(),
      report: this.exportReport(),
      template: this.templateTester.exports()
      // profileChange: functions.database.ref('users/{userKey}/accounts/' + this.baseServiceName + '/{accountId}/').onWrite(this.profileChange.bind(this))
    };
  }
}
