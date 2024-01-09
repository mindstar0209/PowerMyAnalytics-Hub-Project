import {GoogleAPIClient} from './google.helper';
import {googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import * as express from 'express';
import * as cors from 'cors';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import * as functions from 'firebase-functions';
import {accountMiddleware} from '../../http/middlewares/account.middleware';
import {GAAccount} from '../../../../shared/interfaces/google-analytics.interface';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteGAImport} from '../../background/ga-import/ga-import.on-write';
import {InitialTask, Task, Tasker} from '../../background/tasker/tasker';
import {GaImportsService} from '../../services/ga-imports.service';
import {GoogleAnalyticsImportDocument} from '../../../../shared/types/import';
import {DataImporter} from '../base/base.importer';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import * as admin from 'firebase-admin';
import {LogsService} from '../../services/logs/logs.service';
import {DataConnector, GoogleAnalyticsConnectorConfig, ReportDataConfig} from '../base/base.connector';
import {UnrecoverableError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataConnectorReport, ReportRequestParams, ReportResponse} from '../base/report/base.report';
import {toShortISO} from '../../../../shared/utils/date/date';
import {sumObjectsMetrics} from '../../utils/sum-objects/sum-objects';
import {Token} from 'simple-oauth2';
import {isEqual} from 'lodash';
import {Parser as JSONParser} from 'json2csv';
import {concurrentPromises} from '../../utils/promise-concurrent/promise-concurrent';
import {accountsService} from '../../services';
import {applyFilters} from '../../utils/filter/filter';
import {FilterUtils} from '../../../../shared/utils/filter/filter';
import {defaultBucket} from '../../firebase';
import fetch from 'node-fetch';

export interface GoogleAnalyticsAccounts {
  id: string;
  name: string;
  webProperties: {id: string; name: string; internalWebPropertyId: string}[];
}

export interface GoogleAnalyticsDataSources {
  id: string;
  name: string;
  type:
    | 'COST'
    | 'REFUND'
    | 'GEO_WIDENING'
    | 'CAMPAIGN_WIDENING'
    | 'DIMENSION_WIDENING'
    | 'ECOMMERCE_WIDENING'
    | 'CONTENT_WIDENING'
    | 'USER_WIDENING';
  profilesLinked: string[];
}

export interface GAUploadedFile {
  id: string;
  kind: string;
  accountId: string;
  customDataSourceId: string;
  status: string;
  uploadTime: Date;
}

const GAMetricFields = ['adCost', 'adClicks', 'impressions'];
const GAMainDimensionsFields = ['date', 'source', 'medium'];
const GAImportField = 'ga:referralPath';

type GoogleAnalyticsType = 'imports';

interface GoogleAnalyticsReportDataConfig extends ReportDataConfig, GoogleAnalyticsImportDocument {
  type: GoogleAnalyticsType;
}

export class GoogleAnalyticsImporter extends DataImporter<GoogleAccount, GoogleOAuthProvider> {
  title = 'Google Analytics Importer';

  noOverride = new Set(['imports']); // Don't delete jobs from the database

  tasksCollection = 'gaImports';

  client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.main);

  addDateToReport = false;

  private connectorsByType: Dictionary<DataConnector> = {};

  constructor(private connectors: DataConnector[]) {
    super('google_ga_importer', new GoogleOAuthProvider());

    this.connectors.forEach(connector => {
      this.connectorsByType[connector.type] = connector;
    });
  }

  /***
   * Get GA Accounts and Web Properties for Google Account
   */
  async gaAccounts(account: FirebaseFirestore.DocumentSnapshot): Promise<GAAccount[]> {
    const token = await this.provider.getToken(account);
    const data: {items: GoogleAnalyticsAccounts[]} = await this.client.request('management/accountSummaries', token);

    return data.items.map(a => ({
      id: a.id,
      name: a.name,
      properties: a.webProperties
        ? a.webProperties.map(p => ({
            id: p.id,
            name: p.name,
            internalWebPropertyId: p.internalWebPropertyId,
          }))
        : [],
    }));
  }

  async gaAccountsReq(req: express.Request, res: express.Response) {
    const accounts = await this.gaAccounts(req.accountSnapshot);
    res.json(accounts);
  }

  /***
   * Get GA Data Sources given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaDataSources(token: Token, gaAccountId: string, gaWebPropertyId: string) {
    const profiles: {items: GoogleAnalyticsDataSources[]; totalResults: number} = await this.client.request(
      `management/accounts/${gaAccountId}/webproperties/${gaWebPropertyId}/customDataSources`,
      token
    );

    if (profiles.totalResults === 0) {
      return [];
    }

    return profiles.items.map(({id, name, type, profilesLinked}) => ({id, name, type, profiles: profilesLinked}));
  }

  async gaDataSourcesReq(req: express.Request, res: express.Response) {
    const token = await this.provider.getToken(req.accountSnapshot);
    const dataSources = await this.gaDataSources(
      token,
      req.query.gaAccountId as string,
      req.query.gaWebPropertyId as string
    );
    res.json(dataSources);
  }

  /***
   * Get GA Profiles given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaProfiles(account: FirebaseFirestore.DocumentSnapshot, gaAccountId: string, gaWebPropertyId: string) {
    const token = await this.provider.getToken(account);
    const profiles: {items: GoogleAnalyticsAccounts[]} = await this.client.request(
      'management/accounts/' + gaAccountId + '/webproperties/' + gaWebPropertyId + '/profiles',
      token
    );

    return profiles.items.map(({id, name}) => ({id, name}));
  }

  async gaProfilesReq(req: express.Request, res: express.Response) {
    const profiles = await this.gaProfiles(
      req.accountSnapshot,
      req.query.gaAccountId as string,
      req.query.gaWebPropertyId as string
    );
    res.json(profiles);
  }

  async getViewData(
    importId: string | null,
    viewId: string,
    dateRange: DateRange,
    token: Token,
    dimensions: string[],
    metrics: string[],
    filters: string[] = []
  ): Promise<Dictionary[]> {
    if (importId) {
      filters.push(GAImportField + '==' + importId);
    }
    const query: Dictionary<string> = {
      ids: 'ga:' + viewId,
      'start-date': toShortISO(dateRange.start),
      'end-date': toShortISO(dateRange.end),
      'max-results': '10000', // Maximum ga would allow
      metrics: metrics.map(f => 'ga:' + f).join(','),
      dimensions: dimensions.map(f => 'ga:' + f).join(','),
    };
    if (filters.length > 0) {
      query.filters = filters.join(';');
    }
    const result = await this.client.request('data/ga?' + new URLSearchParams(query), token, null, 'GET', -1, 'rows');

    if (!result.rows) {
      return [];
    }

    return result.rows.map((row: Dictionary) => {
      const obj: Dictionary = {};
      result.columnHeaders.forEach(({name, columnType}: any, i: number) => {
        let v = row[i];
        if (columnType === 'METRIC') {
          v = Number(v);
        }
        obj[name] = v;
      });
      return obj;
    });
  }

  async listFiles(
    token: Token,
    gaAccountId: string,
    webPropertyId: string,
    dataSourceId: string
  ): Promise<GAUploadedFile[]> {
    const files = await this.client.request(
      `management/accounts/${gaAccountId}/webproperties/${webPropertyId}/customDataSources/${dataSourceId}/uploads`,
      token
    );
    return files.items.map((item: any) => ({...item, uploadTime: new Date(item.uploadTime)}));
  }

  formatDataAsGA(data: any[], gaFieldsObj: GoogleAnalyticsConnectorConfig, config: GoogleAnalyticsReportDataConfig) {
    // Create data in desired format
    return data.map(datum => {
      const newDatum: Dictionary<string> = {};
      Object.entries(gaFieldsObj).forEach(([gaName, schemaNames]) => {
        const values = schemaNames.map((f: string) => datum[f]).filter(Boolean);
        newDatum['ga:' + gaName] = values.length > 0 ? values[0] : GAMetricFields.indexOf(values) > -1 ? '0' : '';
      });

      try {
        newDatum['ga:date'] = toShortISO(new Date(newDatum['ga:date'])).replace(/-/g, '');
      } catch (e) {
        console.error('errored', newDatum['ga:date'], datum);
        throw e;
      }

      if (!newDatum['ga:source']) {
        newDatum['ga:source'] = config.settings.defaultSource;
      }
      if (!newDatum['ga:medium']) {
        newDatum['ga:medium'] = config.settings.defaultMedium;
      }

      Object.keys(newDatum).forEach(k => (newDatum[k] = newDatum[k] || '(not provided)'));

      return newDatum;
    });
  }

  rows2dict(rows: any[], dimensions: string[]) {
    const dict: Dictionary = {};
    rows.forEach(row => (dict[dimensions.map(d => row['ga:' + d]).join(',')] = row));
    return dict;
  }

  groupMainGAData(gaData: any[]) {
    const gaNames = GAMainDimensionsFields.concat(GAMetricFields).map(f => 'ga:' + f);
    const reducedGroupedData: Dictionary[] = [];
    gaData.forEach(row => {
      const obj: Dictionary = {};
      gaNames.forEach(f => (obj[f] = row[f]));
      reducedGroupedData.push(obj);
    });
    return this.rows2dict(
      sumObjectsMetrics(
        reducedGroupedData,
        GAMetricFields.map(m => 'ga:' + m),
        new Set()
      ),
      GAMainDimensionsFields
    );
  }

  async uploadData(
    connector: DataConnector,
    config: GoogleAnalyticsReportDataConfig,
    dateRange: DateRange,
    data: Dictionary[],
    token: Token,
    title?: string
  ) {
    data.forEach(datum => {
      if ('id' in config) {
        datum[GAImportField] = config.id;
      }
      datum['ga:importBehavior'] = 'OVERWRITE';
    });

    const json2csvParser = new JSONParser({fields: Object.keys(data[0])});
    const csv = json2csvParser.parse(data);
    const utf8 = Buffer.from(csv).toString('utf8');
    const base64Data = Buffer.from(utf8).toString('base64');

    // fs.writeFileSync('upload-test.csv', utf8);
    // fs.writeFileSync('upload-test.json', JSON.stringify(data));
    // throw new Error('test');

    const contentType = 'application/octet-stream';
    const metadata = {
      title:
        title ||
        `PowerMyAnalytics - ${connector.title} - ${toShortISO(dateRange.start)} - ${toShortISO(dateRange.end)}.csv`,
      mimeType: contentType,
    };

    const lineBreak = '\r\n';
    const boundary = '-------314159265358979323846';
    const delimiter = `${lineBreak}--${boundary}${lineBreak}`;

    const multipartRequestBody =
      delimiter +
      `Content-Type: application/json${lineBreak}${lineBreak}` +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Disposition: form-data; name="${metadata.title}"; filename="${metadata.title}"${lineBreak}` +
      `Content-Type: ${contentType}${lineBreak}` +
      `Content-Transfer-Encoding: base64${lineBreak}` +
      lineBreak +
      base64Data +
      `${lineBreak}--${boundary}--`;

    const url = `${this.provider.config.api.analytics.uploads}management/accounts/${config.ga.accountId}/webproperties/${config.ga.webPropertyId}/customDataSources/${config.ga.dataSourceId}/uploads?uploadType=multipart`;
    console.log('Uploading', url);

    const req = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + token.access_token,
        'Content-Type': `multipart/mixed; boundary="${boundary}"`,
      },
      body: multipartRequestBody,
    });

    const res = await req.text();

    const json = JSON.parse(res);
    console.info('Upload response', json);

    if ('error' in json) {
      throw new Error(json.error.message);
    }

    // Save the file to storage
    const filePath = `ga_imports/${config.id}/${metadata.title}`;
    const file = defaultBucket.file(filePath);
    console.log('Saving GA import file:', config.id, filePath);
    await file.save(utf8, {contentType: 'text/csv'});

    return {...json, fileName: metadata.title, filePath};
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleAnalyticsReportDataConfig
  ): Promise<DataResponse> {
    const connector: DataConnector = this.getConnector(config.connector.type);

    const {gaFieldsObj, gaFieldNames, schemaFields} = this.getGAFields(connector);
    // console.log('GA fields:', gaFieldsObj, gaFieldNames, schemaFields);
    const accountSnapshot = await accountsService.accountRef(config.connector.accountId).get();
    const organizationSnapshot: any = await config.organization.get();
    const connectorConfig: any = connector.parseConfig(config.connector.config);
    const connectorFilter: any = config.connector.filter ? JSON.parse(config.connector.filter) : {};

    const data = await this.getConnectorData(
      connector,
      accountSnapshot,
      organizationSnapshot,
      dateRange,
      schemaFields,
      connectorConfig
    );

    if (data.length === 0) {
      return new DataResponse([]);
    }

    console.log('Got data', data.length);
    console.log('making 1 ga request');

    const dimensions = gaFieldNames.filter(
      f => GAMainDimensionsFields.indexOf(f) === -1 && GAMetricFields.indexOf(f) === -1
    );
    // Format data dimensions to not have new lines
    data.forEach(datum =>
      Object.entries<string>(datum)
        .filter(([_, v]) => typeof v === 'string' && v.indexOf('\n') > -1)
        .forEach(([k, v]) => (datum[k] = v.replace(/\n/g, ' ')))
    );

    // Get GA Data after connector data, to avoid quotas from GA if no data
    const gaSummaryData = await this.getGASummaryData(config.id, config.ga.profileId, dateRange, account);

    // fs.writeFileSync('bing.json',JSON.stringify(data));
    let gaData = this.formatDataAsGA(data, gaFieldsObj, config);

    // Filter GA data before grouping
    const filterSimplified = FilterUtils.getFiltersSimplified(connectorFilter);
    // console.log('GA filter:', connectorFilter, filterSimplified);

    // Filter on dimensions and metrics
    gaData = applyFilters(gaData, filterSimplified, true); // dimensions
    gaData = applyFilters(gaData, filterSimplified, false); // metrics

    // fs.writeFileSync('bing-ga.json',JSON.stringify(gaData));
    const groupedReducedData = this.groupMainGAData(gaData); // Reduce and group data to compare with view summary
    // fs.writeFileSync('bing-reduced.json',JSON.stringify((groupedReducedData)))

    const zeroMetrics: Dictionary = {};
    GAMetricFields.forEach(m => (zeroMetrics['ga:' + m] = 0));

    const resetData: Dictionary[] = [];
    const summaryDifferences = Object.entries(gaSummaryData).filter(
      ([k, v]: [string, Dictionary]) => !(k in groupedReducedData) || !isEqual(groupedReducedData[k], v)
    );
    console.log('Summary length', Object.keys(gaSummaryData).length);
    console.log('Summary difference length', summaryDifferences.length);
    await concurrentPromises(
      10,
      summaryDifferences.map(([k, v]: [string, Dictionary]) => {
        return async () => {
          const filter = GAMainDimensionsFields.map(d => 'ga:' + d).map(d => d + '==' + v[d]);
          const viewData = await this.getViewData(
            config.id,
            config.ga.profileId,
            dateRange,
            account.token,
            dimensions,
            GAMetricFields,
            filter
          );
          viewData.forEach((row: Dictionary) => {
            resetData.push({...v, ...row, ...zeroMetrics});
          });
        };
      })
    );

    const groupedData = sumObjectsMetrics(
      resetData.concat(gaData),
      GAMetricFields.map(m => 'ga:' + m),
      new Set()
    );
    const uploadRes = await this.uploadData(connector, config, dateRange, groupedData, account.token);

    // Log info about file uploaded
    // console.log('GA import data length:', groupedData.length);
    // console.log('GA import upload response:', uploadRes);
    const file = uploadRes.fileName;
    const link =
      'https://storage.cloud.google.com/power-my-analytics.appspot.com/' + encodeURIComponent(uploadRes.filePath);
    const time = uploadRes.uploadTime.substr(0, 16).replace('T', ' ');
    await LogsService.log(GaImportsService.importRef(config.id), 'gaImport.taskUploadedFile', {file, link, time});

    return new AsyncDataResponse(uploadRes.id);
  }

  async asyncReportStatus(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleAnalyticsReportDataConfig,
    reportInfo: any
  ) {
    const gaConfig = config.ga;

    const statusRes = await this.client.request(
      `management/accounts/${gaConfig.accountId}/webproperties/${gaConfig.webPropertyId}/customDataSources/${gaConfig.dataSourceId}/uploads/${reportInfo}`,
      account.token
    );
    console.info('Polling status', statusRes);
    if (statusRes.status === 'FAILED') {
      throw new Error(statusRes.errors.join(' AND '));
    }
    return statusRes.status === 'COMPLETED' ? reportInfo : false;
  }

  async asyncReportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleAnalyticsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    return new DataResponse([]);
  }

  async initialTasks(importSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const imp: any = {...importSnapshot.data(), id: importSnapshot.id};
    const dateRange = Tasker.taskDateRange(31);

    const queries = this.queries(imp);
    return this.getAccountTasks(imp, dateRange, queries);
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
    let imports: GoogleAnalyticsImportDocument[] = await GaImportsService.listByOffset(timeOffset);
    console.log('GA Imports in offset', timeOffset, '=', imports.length);

    // Filter imports not belonging to an active organization
    imports = imports.filter(_import => organizations.has(_import.organization.id));
    console.log('GA Imports of active organizations', imports.length);

    const dateRange = Tasker.taskDateRange(days, from, this.minTaskDays);

    const fakeAccounts: GoogleAccount[] = imports.map(imp => ({id: imp.id} as unknown as GoogleAccount));

    const allTasks: InitialTask[][] = await Promise.all(
      fakeAccounts.map(account => {
        const queries = this.queries(account);
        return this.getAccountTasks(account, dateRange, queries, false);
      })
    );

    return allTasks.reduce((a, b) => a.concat(b), []);
  }

  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    if (!task.auxiliary) {
      await LogsService.log(GaImportsService.importRef(task.refId), 'gaImport.taskStarted', task.dates);
    }
    return super.preRun(task, managerRef);
  }

  async run(task: Task): Promise<Task[]> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError("Reference for task doesn't exist");
    }

    const importConfig: GoogleAnalyticsImportDocument = snapshot.data() as GoogleAnalyticsImportDocument;
    importConfig.id = snapshot.id;

    const accountSnapshot: any = await importConfig.account.get();
    if (!accountSnapshot.exists) {
      throw new UnrecoverableError("Import account reference for task doesn't exist");
    }

    const googleAccount: GoogleAccount = await this.provider.getAccount(accountSnapshot);

    const report = await this.runDataTask({...task, query: importConfig}, googleAccount);

    return report.extras.map(e => this.mutateTask(task, e));
  }

  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker === 0) {
      await LogsService.log(GaImportsService.importRef(task.refId), 'gaImport.taskSuccess');
    }

    return [];
  }

  exportWaterfall() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(authMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(accountMiddleware); // Validate Account
    app.use(permissionMiddleware(RoleAction.ViewGAAccounts)); // Validate permission
    app.get('/', this.gaAccountsReq.bind(this));
    app.get('/data-sources', this.gaDataSourcesReq.bind(this));
    app.get('/profiles', this.gaProfilesReq.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportOnWrite(tasker: Tasker) {
    return functions.firestore
      .document('gaImports/{id}')
      .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
        new OnWriteGAImport(this, tasker).init(snap, context)
      );
  }

  gaExports(tasker: Tasker): {[p: string]: any} {
    return {
      accounts: this.exportWaterfall(),
      onWrite: this.exportOnWrite(tasker),
    };
  }

  private getConnector(type: string): DataConnector {
    if (!(type in this.connectorsByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.connectorsByType[type];
  }

  private getGAFields(connector: DataConnector) {
    const gaFieldsObj = connector.googleAnalyticsConfig;
    if (!gaFieldsObj) {
      throw new UnrecoverableError("Connector doesn't support Google Analytics Imports");
    }

    const gaFieldNames = Object.keys(gaFieldsObj);

    const schemaFields: Set<string> = new Set(Object.values(gaFieldsObj).reduce((a, b) => a.concat(b), []));

    return {gaFieldsObj, gaFieldNames, schemaFields};
  }

  private async getGASummaryData(importId: string, profileId: string, dateRange: DateRange, account: GoogleAccount) {
    const gaViewSummaryData = await this.getViewData(
      importId,
      profileId,
      dateRange,
      account.token,
      GAMainDimensionsFields,
      GAMetricFields
    );
    return this.rows2dict(gaViewSummaryData, GAMainDimensionsFields);
  }

  private async getConnectorData(
    connector: DataConnector,
    accountSnapshot: FirebaseFirestore.DocumentSnapshot,
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot,
    dateRange: DateRange,
    fields: Set<string>,
    config: any
  ): Promise<any[]> {
    const params: ReportRequestParams = {
      source: 'google_analytics',
      dateRange,
      fields,
      config,
      options: {aggregate: true, live: true},
    };
    const report = new DataConnectorReport(connector, params, organizationSnapshot);
    await report.init(accountSnapshot);

    const mainData = ((await report.get()) as any).data.filter((d: any) => Object.keys(d).length > 0);

    return connector.augmentReportData(organizationSnapshot, accountSnapshot, dateRange, fields, config, mainData);
  }

  async exportReports(
    account: GoogleAccount,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void> {
    return;
  }
}
