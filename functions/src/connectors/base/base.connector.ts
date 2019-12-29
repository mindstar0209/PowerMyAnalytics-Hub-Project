import {InitialTask, Task, Tasker, TaskManager} from '../../background/tasker/tasker';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {wait} from '../../../../shared/utils/wait/wait';
import {ConnectorOAuthProvider} from './base.oauth';
import {OrganizationConnection} from '../../../../shared/types/organization';
import {ProviderAccountDocument} from './account.document';
import {ConfigItem} from '../../../../shared/types/connector';
import * as express from 'express';
import 'express-async-errors';
import * as cors from 'cors';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware} from '../../http/middlewares/organization.middleware';
import * as functions from 'firebase-functions';
import {accountMiddleware} from '../../http/middlewares/account.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import * as admin from 'firebase-admin';
import {AccountsService} from '../../services/accounts.service';
import {dayTime} from '../../../../shared/utils/date/date';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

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
}

export class AsyncDataResponse {
  constructor(public data: any) {
    if (!Array.isArray(this.data)) {
      this.data = [this.data];
    }
    console.info('Created', 'AsyncDataResponse', this.data);
  }
}


export abstract class DataConnector<T extends ProviderAccountDocument = ProviderAccountDocument, R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>, S extends ReportDataConfig = ReportDataConfig> implements TaskManager {
  // Connector Metadata
  readonly title: string = this.provider.title; // Title of the connector (e.g. Facebook Ads)
  color: { base: string, contrast: string } = this.provider.color;
  logoName: string = this.provider.logoName;

  readonly configMainKey: string | undefined; // What is the main field in the config
  readonly dateColumn: string = 'date';

  readonly lifetimeReporting: Dictionary<[string, string[]]> = {}; // What table, what is the travel key, and what are the table's unique keys
  readonly noOverride: Set<string> = new Set(); // Do not delete from DB if nothing was found

  readonly useRequestedConfig = true; // Do we use the requested config, or queries?

  readonly dontFetch: Set<string> = new Set(); // Is there anything we don't want to cache?
  readonly dateRangeSensitive: boolean | number | object = 60; // Maximum gap in a single task
  readonly dateRangeInvariant: Set<string> = new Set(); // Doesn't matter what date range is given
  readonly dateRangeExclusive: Set<string> = new Set(); // Reports that use exclusive date range (doesn't include last day)
  readonly overrideQueryDays: Dictionary<number> = {}; // In days, what is the default we want to query a specific type

  tablesPriority: string[] = []; // Left-to-right priority of table to fetch from, given fields exist in multiple tables
  tablesJoin: { [key: string]: ExtraTablesJoin } = {}; // An object, keyed with the MAIN report table, valued with another object keyed with the OTHER tables, valued with an array of join keys

  readonly asyncPollingWait: number = 2000; // For asynchronous tasks, how long to wait between polling

  readonly googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig; // Mapping of fields for Google Analytics Imports

  readonly appsScriptIds?: string[]; // Apps-script IDs for the project files for this connector
  readonly dataStudioDeployment?: string; // Link to the public deployment on data studio


  protected constructor(public type: string, public provider: R, protected tasker?: Tasker) {
  }


  // Get data live from the connector for a given account
  abstract async reportData(account: T, dateRange: DateRange, config: S): Promise<any[] | AsyncDataResponse>;

  // Check if asynchronous report detailed in `reportInfo` is ready
  async asyncReportStatus(account: T, dateRange: DateRange, config: S, reportInfo: any): Promise<any> {
    return this.provider.asyncReportStatus(account, dateRange, config, reportInfo);
  }

  // Download the asynchronous report detailed in `reportInfo` and `reportStatus`
  async asyncReportData(account: T, dateRange: DateRange, config: S, reportInfo: any, reportStatus: any): Promise<any[]> {
    return this.provider.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // Synchronize the process of asynchronous report by creating the report, polling its status, and finally downloading it
  async syncData(account_: T, dateRange: DateRange, config: S): Promise<any[]> {
    let account = account_;
    const reportData: any[] | AsyncDataResponse = await this.reportData(account, dateRange, config);

    if (Array.isArray(reportData)) {
      return reportData;
    }

    // In the case where data is asynchronous
    const responses = await Promise.all(reportData.data.map(async (reportInfo: any) => {
      let reportStatus;
      do {
        await wait(this.asyncPollingWait);
        console.info('Polling report', reportInfo);

        account = await this.provider.getAccountByData(account); // Refresh token if needed
        reportStatus = await this.asyncReportStatus(account, dateRange, config, reportInfo);
      } while (!reportStatus);

      console.info('Getting Report Data', reportStatus);
      account = await this.provider.getAccountByData(account); // Refresh token if needed
      return this.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    }));

    return (responses as any[]).reduce((a, b) => a.concat(b), []);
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
    const account: T = await this.provider.getAccount(req.account);
    res.json(await this.accountConfig(account));
  }


  // // Get parameters for interface config for an organization
  // async organizationConfig(organization: OrganizationDocument): Promise<ConfigItem[]> {
  //   let label = account.name;
  //   if ('email' in account) {
  //     label += ` (${account.email})`
  //   }
  //   return [{
  //     type: 'SELECT_SINGLE',
  //     name: 'accountId',
  //     displayName: 'Account',
  //     helpText: 'Select the account you want to report on',
  //     options: [{label, value: this.oAuthHandler.id(account)}]
  //   }];
  // }
  //
  // async configRequest(req, res) {
  //   try {
  //     const accounts: any[] = await this.getServiceToken(req, res, {saturate: true});
  //
  //     await Analytics.pageView(req.authId, {path: this.serviceName + '/config', title: 'Config ' + this.title});
  //
  //     console.info('Found user accounts', accounts);
  //     const configs = await Promise.all(accounts.map(([accountId, profile, token]) =>
  //       this.configDataWrapper(req.authId, accountId, profile, token)));
  //
  //     const userAccounts = (await this.userServiceRef(req.authId).once('value')).val();
  //     const finalConfig = this.info(userAccounts).concat(groupConfigs(configs));
  //     res.json(finalConfig);
  //   } catch (e) {
  //     this.errorResponse(e, res, req);
  //     console.error(e);
  //     await gaError(req.authId, this.serviceName + '-config', e.message);
  //   }
  // }
  //
  //
  //
  //
  //

  //
  // async configRequest(req, res) {
  //   try {
  //     const accounts: any[] = await this.getServiceToken(req, res, {saturate: true});
  //
  //     await Analytics.pageView(req.authId, {path: this.serviceName + '/config', title: 'Config ' + this.title});
  //
  //     console.info('Found user accounts', accounts);
  //     const configs = await Promise.all(accounts.map(([accountId, profile, token]) =>
  //       this.configDataWrapper(req.authId, accountId, profile, token)));
  //
  //     const userAccounts = (await this.userServiceRef(req.authId).once('value')).val();
  //     const finalConfig = this.info(userAccounts).concat(groupConfigs(configs));
  //     res.json(finalConfig);
  //   } catch (e) {
  //     this.errorResponse(e, res, req);
  //     console.error(e);
  //     await gaError(req.authId, this.serviceName + '-config', e.message);
  //   }
  // }
  //
  //
  // schema(req = null, res = null, ttl = 60 * 60 * 1000) {
  //   const lang = req ? (req.query.lang ? req.query.lang.split('-')[0].split(' ')[0] : DEFAULT_LANG) : DEFAULT_LANG;
  //   return cachedMethod(this.serviceName + '-schema-' + lang, () => createSchema(db, this.ref, this, lang), ttl);
  // }
  //
  // async schemaRequest(req, res) {
  //   if (req.headers.authorization) {
  //     await authRequest(req, res, this.ref, {}, () =>
  //       Analytics.pageView(req.authId, {path: this.serviceName + '/schema', title: 'Schema ' + this.title}));
  //   }
  //   try {
  //     if (req && req.query.config && this.configMainKey) {
  //       let config;
  //       try {
  //         config = JSON.parse(req.query.config);
  //       } catch (e) {
  //         throw new BadRequestError('Must include a valid JSON config');
  //       }
  //       if (!(this.configMainKey in config)) {
  //         throw new InvalidConfigRequestError();
  //       }
  //     }
  //     const schema = await this.schema(req, res);
  //     res.json(schema);
  //   } catch (e) {
  //     this.errorResponse(e, res, req);
  //   }
  // }
  //
  // getReportParams(query) {
  //   if (!query.start || !query.end || !query.fields) {
  //     throw new BadRequestError('Must include "start", "end", "fields"');
  //   }
  //
  //   let config;
  //   try {
  //     config = JSON.parse(query.config);
  //     if ('subscriptionId' in config) { // Remove old config
  //       delete config['subscriptionId'];
  //     }
  //   } catch (e) {
  //     throw new BadRequestError('Must include a valid JSON config');
  //   }
  //
  //   if (Object.keys(config).length === 0) {
  //     throw new InvalidConfigRequestError();
  //   }
  //
  //
  //   let options;
  //   try {
  //     options = JSON.parse(query.options);
  //   } catch (e) {
  //     options = {};
  //   }
  //
  //   const start = new Date(query.start);
  //   let end = new Date(query.end);
  //   const now = new Date();
  //   if (end > now) {
  //     end = now;
  //   }
  //
  //   const fields = new Set(query.fields.split(','));
  //
  //   return {start, end, config, fields, options, aggregate: 'aggregate' in query}
  // }
  //
  //
  // verifyCollectionColumns(requestableSchema) {
  //   const collectionColumns = requestableSchema.filter(s => s.collection);
  //   const isCollectionMode = collectionColumns.length > 0;
  //   let collectionColumn = null;
  //   if (isCollectionMode) {
  //     const collectionUniqueColumns = [...new Set(collectionColumns.map(s => s.requestColumn))];
  //     if (collectionUniqueColumns.length > 1) {
  //       throw new BadRequestError('Can only have one unique collection per request.');
  //     }
  //     collectionColumn = collectionUniqueColumns[0];
  //
  //     if (requestableSchema.some(s => s.requestColumn !== collectionColumn && s.semantics && s.semantics.conceptType === 'METRIC')) {
  //       throw new BadRequestError('Can only have dimensions in a request with a collection, not metrics.');
  //     }
  //   }
  //
  //   return {isCollectionMode, collectionColumn};
  // }
  //
  // getAccountKeysByConfig(accounts, config, reportType, timeTravel: boolean) {
  //   if (accounts.length === 0) {
  //     throw new BadRequestError('We lost access to your account. Please re-connect.');
  //   }
  //
  //   let relevantAccount, relevantKeys = [];
  //
  //   if (!this.configMainKey || this.configMainKey in config) { // Make sure the config key is in the config
  //     accounts.forEach(([accountId, account, token]) => {
  //       const queries = this.queries(account);
  //       // console.info('queries', queries);
  //       console.info('reportType', reportType);
  //       console.info('config', config);
  //       if (!(reportType in queries)) {
  //         console.info('reportType in queries', reportType in queries);
  //         return;
  //       }
  //       const reportTypeQueries = queries[reportType].filter(q => isSubObject(config, q) || isSubObject(q, config));
  //       if (reportTypeQueries.length > 0) {
  //         relevantKeys = relevantKeys.concat(reportTypeQueries);
  //         relevantAccount = {accountId, account};
  //       } else if (!relevantAccount) { // No relevant account yet
  //         if (this.configMainKey) {
  //           const reportTypeMainKeyQueries = queries[reportType].filter(q => q[this.configMainKey] === config[this.configMainKey]);
  //           if (reportTypeMainKeyQueries.length > 0) {
  //             relevantAccount = {accountId, account};
  //             if (timeTravel) {
  //               relevantKeys = relevantKeys.concat(reportTypeMainKeyQueries);
  //             }
  //           }
  //         } else if ('accountId' in config) {
  //           if (config.accountId === accountId) {
  //             relevantAccount = {accountId, account};
  //             relevantKeys = queries[reportType];
  //           }
  //         }
  //       }
  //     });
  //   }
  //
  //   if (!relevantAccount) {
  //     throw new BadRequestError(`Couldn't find a user to get this configured report / type '${reportType}'. Denied for security reasons.`);
  //   }
  //
  //   console.info('relevantKeys', relevantKeys);
  //   console.info('relevantAccount', relevantAccount.accountId);
  //
  //   return {relevantAccount, relevantKeys};
  // }
  //
  // tableNameFromSchema(requestableSchema) {
  //   console.info('Looking for possible tables', requestableSchema);
  //   let possibleTables = requestableSchema.map(f => f.tables).reduce(intersect, null); // First, try not to join
  //   if (!possibleTables || possibleTables.length === 0) {
  //     possibleTables = requestableSchema.map(f => f.tables.concat(f.join || [])).reduce(intersect, null);
  //     if (!possibleTables || possibleTables.length === 0) {
  //       throw new BadRequestError('Can\'t mix and match fields from different tables');
  //     }
  //   }
  //   console.info('Possible Tables', possibleTables);
  //   possibleTables.sort((a, b) => 100 / this.tablesPriority.indexOf(a) > 100 / this.tablesPriority.indexOf(b) ? -1 : 1);
  //   return possibleTables[0];
  // }
  //
  // minimumSchemaTables(possible: string[], schema: any[]) {
  //   // This is a heuristic. Checking every combination of tables would be reckless.
  //   let s = Array.from(schema).map(f => ({...f, allTables: f.tables.concat(f.join || [])}));
  //
  //   const tables = {};
  //   while (s.length > 0) {
  //     const counter = {};
  //     possible.forEach(t => counter[t] = s.filter(f => f.allTables.indexOf(t) > -1));
  //     const largest = Object.keys(counter).reduce((a, b) => counter[a].length > counter[b].length ? a : b);
  //     if (counter[largest].length === 0) {
  //       throw new Error('Couldn\'t join tables, missing top-level join')
  //     }
  //     tables[largest] = counter[largest];
  //     s = s.filter(f => f.allTables.indexOf(largest) === -1);
  //   }
  //   return tables;
  // }
  //
  // private timeSplits(data, request, isTimeTravel, forceLive): Array<Array<DateRange>> {
  //   const onlyCache = [[{start: request.start, end: request.end}], []];
  //   const onlyLive = [[], [{start: request.start, end: request.end}]];
  //
  //   if (forceLive) {
  //     console.info('Forced Live');
  //     return onlyLive;
  //   }
  //
  //   if (isTimeTravel) {
  //     console.info('Forced Cache by Time Travel');
  //     return onlyCache;
  //   }
  //
  //   return cacheLiveRange(data, request)
  //   // if (data.start <= request.start && data.end >= request.end) {
  //   //   console.info('Database includes time period', request.start, request.end);
  //   //   return onlyCache;
  //   // } else {
  //   //   console.info('Database doesn\'t includes time period', request.start, request.end);
  //   //   console.info('It only includes', data.start, data.end);
  //   //   return onlyLive;
  //   // }
  // }
  //
  // getCachedData(tableName, dateRanges, timeTravelRequest, isDateInvariant: boolean, uniqueColumnNames, relevantKeys) {
  //   if (dateRanges.length === 0) {
  //     return [];
  //   }
  //
  //   const dateWhere = (col) => isDateInvariant ? '1 = 1' : '(' + dateRanges.map(({start, end}) => {
  //     const startStr = start.toISOString().substr(0, 10);
  //     const endStr = end.toISOString().substr(0, 10);
  //     return `${col} BETWEEN "${startStr}" AND "${endStr} 23:59:59"`
  //   }).join(') OR (') + ')';
  //
  //
  //   const where = Database.buildWhereFromKeys(relevantKeys);
  //
  //   const fields = '`' + uniqueColumnNames.join('`, `') + '`';
  //
  //   let sql;
  //   if (timeTravelRequest) {
  //     console.info('Time Travel Request', timeTravelRequest);
  //     const [travelColumn, groupKeysArray] = timeTravelRequest;
  //     const groupKeys = groupKeysArray.join(',');
  //     const innerSelect = `SELECT MAX(id) as id FROM ${tableName} WHERE (${where}) AND (${dateWhere(travelColumn)}) GROUP BY ${groupKeys}`;
  //     sql = `SELECT ${fields} FROM ${tableName} a INNER JOIN (${innerSelect}) b ON a.id = b.id`;
  //   } else {
  //     sql = `SELECT ${fields} FROM ${tableName} a WHERE (${where}) AND (${dateWhere(this.dateColumn)})`;
  //   }
  //
  //   return db.query(sql);
  // }
  //
  // updateUserUsage(userKey, user, accountId, config) {
  //   const today = new Date().toISOString().substr(0, 10);
  //   const usageKey = this.configMainKey ? escapeDBString(config[this.configMainKey]) : accountId;
  //
  //   if (!user.usage || !user.usage[this.serviceName] || user.usage[this.serviceName][usageKey] !== today) {
  //     return this.userRef(userKey).child('usage').child(this.serviceName).child(usageKey).set(today);
  //   }
  //   return Promise.resolve();
  // }
  //
  // joinTables(name, obj) {
  //   let joins = '';
  //   if (obj.extra) {
  //     Object.keys(obj.extra).forEach(t => {
  //       const keys = obj.extra[t].keys.map(k => `${this.serviceName}_${name}.${k} = ${this.serviceName}_${t}.${k}`).join(' AND ');
  //       joins += ` LEFT JOIN ${this.serviceName}_${t} ON ${keys}`;
  //       if ('extra' in obj.extra[t]) {
  //         joins += this.joinTables(t, obj.extra[t]);
  //       }
  //     });
  //   }
  //   return joins
  // }
  //
  // getOtherTables(join) {
  //   let arr = [];
  //   if (join) { // if .extra
  //     const types = Object.keys(join);
  //
  //     arr = arr.concat(types);
  //
  //     types.forEach(t => { // recursive call
  //       arr = arr.concat(this.getOtherTables(join[t].extra))
  //     })
  //   }
  //   return arr;
  // }
  //
  // async getReportData(userKey, user, accounts, config, dateRange, requestableSchema, isZohoActive = true, paymentUrl = '', extraColumns: any = {}): Promise<any[]> {
  //   if (requestableSchema.length === 0 || dateRange.end < dateRange.start) {
  //     return [extraColumns]; // Just the columns we can show the user
  //   }
  //
  //   // Do not allow requests if trial is over.
  //   if (!isZohoActive) {
  //     throw new ForbiddenError(`Your trial is over. Visit ${paymentUrl} to pay.`);
  //   }
  //
  //   const reportType = this.tableNameFromSchema(requestableSchema);
  //   const tableName = this.serviceName + '_' + reportType;
  //   const timeTravelTable = this.timeTravel[reportType];
  //
  //   const {isCollectionMode, collectionColumn} = this.verifyCollectionColumns(requestableSchema);
  //   const {relevantAccount, relevantKeys} = this.getAccountKeysByConfig(accounts, config, reportType, timeTravelTable);
  //
  //   this.updateUserUsage(userKey, user, relevantAccount.accountId, config);
  //
  //   const isDateSegmented = Boolean(requestableSchema.find(c => c.name === this.dateColumn));
  //   const timeTravelRequest = isDateSegmented ? false : timeTravelTable;
  //
  //   const forcedLive = requestableSchema.some(c => c.live) || relevantKeys.length === 0;
  //
  //   const isDateInvariant = this.dateInvariant.has(reportType);
  //
  //   // Get coverage if not forced to be live
  //   let coverage;
  //   console.info('forcedLive', forcedLive);
  //   console.info('timeTravelTable', timeTravelTable);
  //   console.info('isDateInvariant', isDateInvariant);
  //   if (forcedLive || timeTravelTable || isDateInvariant) {
  //     coverage = {
  //       ['min_' + this.serviceName]: new Date(0),
  //       ['max_' + this.serviceName]: new Date(0),
  //     }
  //   } else {
  //     const coverageAccounts = {[this.baseServiceName]: {[relevantAccount.accountId]: relevantAccount.account}};
  //     coverage = await this.user.getUserCoverage(coverageAccounts, this.serviceName, [tableName], config);
  //   }
  //   console.info('Coverage found', coverage);
  //
  //
  //   const [cachedRanges, liveRanges] = this.timeSplits({
  //     start: coverage['min_' + this.serviceName],
  //     end: coverage['max_' + this.serviceName],
  //   }, dateRange, timeTravelTable || isDateInvariant, forcedLive);
  //   console.info({cachedRanges, liveRanges});
  //
  //   const mainTableSchema = requestableSchema.filter(f => f.tables.indexOf(reportType) > -1);
  //   const joinTablesSchema = requestableSchema.filter(f => f.join && f.join.indexOf(reportType) > -1);
  //
  //   const mainColumnNames = mainTableSchema.map(c => c.requestColumn);
  //   if (joinTablesSchema.length > 0) {
  //     Object.keys(this.tablesJoin[reportType]).forEach(c => {
  //       this.tablesJoin[reportType][c].keys.forEach(f => mainColumnNames.push(f));
  //     });
  //   }
  //   const uniqueColumnNames = Array.from(new Set(mainColumnNames));
  //
  //   const cachePromise = this.getCachedData(tableName, cachedRanges, timeTravelRequest, isDateInvariant, uniqueColumnNames, relevantKeys);
  //   const liveRequestConfig = {type: reportType, ...config, fields: uniqueColumnNames};
  //
  //   const isExclusive = this.dateRangeExclusive.has(reportType);
  //
  //   const requestableRanges = liveRanges.map(dates => {
  //     const taskEnd = dates.end
  //     if (isExclusive) {
  //       taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
  //     }
  //     return splitDateRange(dates.start, taskEnd, this.dateSensitive, reportType, isExclusive);
  //   }).reduce((a, b) => a.concat(b), []);
  //
  //   const livePromises = Promise.all(requestableRanges.map((dates) =>
  //     this.syncData(userKey, relevantAccount.accountId, dates, liveRequestConfig)
  //       .then(results => results.filter(r => { // Only rows in relevant date range
  //         if (!(this.dateColumn in r)) {
  //           return true;
  //         }
  //         const date = new Date(r[this.dateColumn]);
  //         return date >= dates.start && date <= dates.end
  //       }))))
  //     .then(results => results.reduce((a, b) => a.concat(b), []))
  //     .catch(e => {
  //       if (e.code && e.code > 0) {
  //         console.warn('Live data error!', e);
  //         throw e;
  //       } else {
  //         console.error('Live data error!', e);
  //         throw new ServerError('We were unable to get live data for this component. Please try again in a few minutes.');
  //       }
  //     });
  //   let data = (await Promise.all([livePromises, cachePromise])).reduce((a, b) => a.concat(b), []);
  //   console.log('Got main data!', data.length);
  //
  //   // Join data
  //   if (data.length > 0 && joinTablesSchema.length > 0) {
  //     const subRequests = this.minimumSchemaTables(Object.keys(this.tablesJoin[reportType]), joinTablesSchema);
  //     console.log('Joining data', Object.keys(subRequests));
  //
  //     await Promise.all(Object.keys(subRequests).map(async t => {
  //       const joinKeysNames = this.tablesJoin[reportType][t].keys;
  //       const joinKeys = joinKeysNames.map(k => '`' + this.serviceName + '_' + t + '`.`' + k + '`');
  //
  //       const otherTables = new Set(this.getOtherTables(this.tablesJoin[reportType][t].extra));
  //       const subSchemaNames = subRequests[t]
  //         .map(c => '`' + this.serviceName + '_' + (c.tables.indexOf(t) > -1 ? t : c.tables.filter(ta => otherTables.has(ta))[0]) + '`.`' + c.requestColumn + '`')
  //         .concat(joinKeys);
  //       const uniqueSubSchemaNames = Array.from(new Set(subSchemaNames)).join(', ');
  //
  //       const where = Database.buildWhereFromKeys(data.map(d => {
  //         const o = {};
  //         joinKeysNames.forEach((k, i) => o[joinKeys[i]] = d[k]);
  //         return o;
  //       }));
  //
  //       const index = {};
  //       const indexKey = (obj) => joinKeysNames.map(k => obj[k]).join('-');
  //
  //       const rows = await db.query(`SELECT ${uniqueSubSchemaNames} from ${this.serviceName}_${t} ${this.joinTables(t, this.tablesJoin[reportType][t])} WHERE ${where}`);
  //       rows.forEach(row => index[indexKey(row)] = row);
  //
  //       data.forEach(d => {
  //         const joined = index[indexKey(d)];
  //         if (joined) {
  //           Object.keys(joined).forEach(k => d[k] = joined[k]);
  //         }
  //       });
  //     }));
  //   }
  //
  //   // Open collection if exists
  //   if (isCollectionMode) {
  //     console.info('Collection by', collectionColumn);
  //     data = data.map((datum) => {
  //       if (!datum[collectionColumn]) {
  //         datum[collectionColumn] = '{"": null}';
  //       }
  //       const collection = JSON.parse(datum[collectionColumn]);
  //       return Object.keys(collection).map((key) => ({
  //         ...datum,
  //         [collectionColumn + '_key']: key,
  //         [collectionColumn + '_value']: collection[key],
  //       }));
  //     }).reduce((a, b) => a.concat(b), []);
  //   }
  //
  //   const minDate = coverage['min_' + this.serviceName];
  //   extraColumns.MinDate = minDate ? minDate.toISOString().slice(0, 10) : '1970-01-01';
  //   const maxDate = coverage['min_' + this.serviceName];
  //   extraColumns.MaxDate = maxDate ? maxDate.toISOString().slice(0, 10) : '1970-01-01';
  //
  //   return data.map(d => ({...d, ...extraColumns}));
  // }
  //
  // async report(req, res): Promise<{ data: any[], schema: any[] }> {
  //   const {start, end, config, fields, options, aggregate} = this.getReportParams(req.query);
  //
  //   // This also adds req.user
  //   const accounts = await this.getServiceToken(req, res, {saturate: true});
  //   await gaEvent(req.authId, {category: this.serviceName, action: `Requesting report data`});
  //
  //   if (!('zoho' in req.user)) {
  //     throw new ServerError('No ZOHO details for user');
  //   }
  //   const isZohoActive = this.zoho.isStatusActive(req.user.zoho.data.status);
  //   const paymentUrl = this.user.paymentURL(req.authId);
  //
  //   const schema: any[] = (await this.schema(req, res)).filter((field) => fields.has(field.name)); // Get connector schema + Filter schema to what the user requested,
  //   const relevantSchema = schema; //.filter((field) => !field.formula); // removing calculated fields.
  //   const requestableSchema = relevantSchema.filter((field) => field.requestColumn); // Filter to fields we can request
  //
  //   const Trial = req.user.zoho.trial_remaining_days > 0 ?
  //     (req.user.zoho.next_billing_at ? Math.round((new Date(req.user.zoho.next_billing_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000)) : req.user.zoho.trial_remaining_days) :
  //     (isZohoActive ? 'Active' : 'Expired');
  //
  //
  //   let data = await this.getReportData(req.authId, req.user, accounts, config, {
  //     start,
  //     end
  //   }, requestableSchema, isZohoActive, paymentUrl, {
  //     Subscription: req.user.zoho.subscriptionId.slice(-7),
  //     Payment: paymentUrl,
  //     Trial
  //   });
  //
  //   console.info('Got data', data.length, 'rows');
  //   // console.info("Data", data);
  //
  //   const uniqueFieldNames = new Set(relevantSchema.map(f => f.name));
  //   // Filter out the response for smaller payload
  //   data = data.map(d => {
  //     const newObj = flatten(d);
  //     Object.keys(newObj).forEach(k => {
  //       if (k.indexOf('.') > -1) {
  //         newObj[k.split('.').join('__')] = newObj[k];
  //         delete newObj[k];
  //       }
  //     });
  //
  //     const newD = {};
  //     uniqueFieldNames.forEach(c => newD[c] = newObj[c] || null);
  //     // Treat types correctly
  //     relevantSchema.forEach(f => {
  //       if (typeof newD[f.name] === 'string' && f.dataType === 'NUMBER') {
  //         newD[f.name] = Number(newD[f.name].replace(',', ''))
  //       }
  //       if (f.dataType === 'STRING' && newD[f.name] === null) {
  //         newD[f.name] = '';
  //       }
  //       if (f.dataType === 'NUMBER' && newD[f.name] === null) {
  //         newD[f.name] = 0;
  //       }
  //
  //       if ('semantics' in f && f.semantics.semanticType === 'METRO_CODE') {
  //         if (!newD[f.name]) {
  //           const fullFieldName = f.name.split('_');
  //           fullFieldName.pop();
  //           newD[f.name] = newObj[fullFieldName.join('_')];
  //         }
  //
  //         newD[f.name] = String(dmaName2Code(newD[f.name]))
  //       }
  //     });
  //
  //     fields.forEach((f: string) => {
  //       if (!(f in newD)) {
  //         newD[f] = null;
  //       }
  //     });
  //
  //     return newD;
  //   });
  //
  //   if (aggregate) {
  //     const metrics = relevantSchema.filter(f => f.semantics && f.semantics.conceptType === 'METRIC').map(f => f.name);
  //     data = sumObjectsMetrics(data, metrics);
  //     console.info('Aggregated data', data.length, 'rows');
  //   }
  //
  //   if ('orderBy' in options) {
  //     const asc = options.descending ? -1 : 1;
  //     data.sort((a, b) => a[options.orderBy] > b[options.orderBy] ? asc : -asc);
  //   }
  //
  //   if ('limit' in options) {
  //     data = data.slice(0, options.limit);
  //   }
  //
  //   console.info('Successfully filtered data');
  //
  //   return {data, schema: relevantSchema};
  // }
  //
  // errorResponse(e, res, req = null) {
  //   if (e.code && e.code > 0) {
  //     console[e.code === 403 ? 'log' : 'warn']('Error to client', e.message, e.code);
  //   } else {
  //     console.error(e);
  //   }
  //
  //   let message = e.message;
  //   if (req && req.user && req.user.zoho) {
  //     message += ' ----- For debugging purposes, your subscription ID is ' + req.user.zoho.subscriptionId;
  //   }
  //
  //   res.status(e.code && e.code > 0 ? e.code : 500).json({message});
  // }
  //
  // async reportRequest(req, res) {
  //   console.info('Request', req.query);
  //   console.info('Reproduce', 'connectors-' + this.serviceName.replace('_', '-') + '-report?' + new URLSearchParams(req.query), req.headers);
  //
  //   try {
  //     const data = await this.report(req, res);
  //     res.json(data);
  //
  //     // res.set('Content-Type', 'text/plain');
  //     // res.set('Content-Encoding', 'gzip');
  //     //
  //     // zlib.gzip(JSON.stringify(data),  (error, result) => {
  //     //   if (error) {
  //     //     throw error;
  //     //   }
  //     //   res.status(200).send(result);
  //     // })
  //   } catch (e) {
  //     this.errorResponse(e, res, req);
  //
  //     if (req.authId) {
  //       await gaError(req.authId, this.serviceName, e.message);
  //     }
  //   }
  //   return Promise.resolve();
  // }
  //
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
  //   return this.privateTasker.createTasks(tasks, this.conf.first_cron_days);
  // }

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

  /**
   * What should happen before a task is executed, to free the tasks lock
   */
  async postRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    return;
  }

  // What tasks exist for this connector
  abstract async queries(account: T): Promise<Dictionary<Omit<S, keyof ReportDataConfig>[]>>;

  async getSingleTask(account: T, dateRange: DateRange, subType: string, query: any): Promise<InitialTask> {
    const dates = {...dateRange};

    if (this.dateRangeExclusive.has(subType)) {
      dates.exclusive = true;
      dates.end.setDate(dates.end.getDate() + 1);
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
      refId: account.id,
      type: this.type,
      priority: false,
      subType,
      query,
      dates
    }
  }

  /**
   * What are the tasks for a given account
   */
  async getAccountTasks(account: T, dateRange: DateRange) {
    const queries = await this.queries(account);
    const getTasks: Promise<InitialTask>[] = Object.entries(queries)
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
  async getTasks(timeOffset: number | null, days?: number): Promise<InitialTask[]> {
    // Run connectors tasks at midnight
    if (timeOffset !== 0 && timeOffset !== null) {
      return [];
    }

    const accounts: T[] = await AccountsService.listByProvider(this.provider.type) as T[];

    const dateRange = Tasker.taskDateRange(days);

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

  exports(): { [key: string]: any } {
    // const opts: functions.RuntimeOptions = {
    //   timeoutSeconds: 300,
    //   memory: '512MB'
    // };

    return {
      config: this.exportConfig(),
      // schema: functions.https.onRequest(this.schemaRequest.bind(this)),
      // report: functions.runWith(opts).https.onRequest(this.reportRequest.bind(this)),
      //
      // profileChange: functions.database.ref('users/{userKey}/accounts/' + this.baseServiceName + '/{accountId}/').onWrite(this.profileChange.bind(this))
    };
  }
}
