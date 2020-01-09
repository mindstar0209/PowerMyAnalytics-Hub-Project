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
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {OnWriteGAImport} from '../../background/ga-import/ga-import.on-write';
import {InitialTask, Task, Tasker} from '../../background/tasker/tasker';
import {GaImportsService} from '../../services/ga-imports.service';
import {GoogleAnalyticsImportDocument} from '../../../../shared/types/import';
import {DataImporter} from '../base/base.importer';
import {DataResponse} from '../base/data-response/data-response';
import * as admin from 'firebase-admin';
import {LogsService} from '../../services/logs/logs.service';


export interface GoogleAnalyticsAccounts {
  id: string;
  name: string;
  webProperties: { id: string; name: string }[]
}

export interface GoogleAnalyticsDataSources {
  id: string;
  name: string;
  profilesLinked: string[]
}

// const METRICS = ['adCost', 'adClicks', 'impressions'];


export class GoogleAnalyticsImporter extends DataImporter<GoogleAccount, GoogleOAuthProvider> {
  title = 'Google Analytics Importer';

  noOverride = new Set(['imports']); // Don't delete jobs from the database
  dateSensitive = 30; // Create tasks 30 days max at a time
  includeQuery = false;

  client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.main);

  dataStudioConfigs = [{
    appsScriptId: '',
    deploymentId: '',
    templateId: ''
  }];

  constructor() {
    super('google_analytics', new GoogleOAuthProvider());
  }

  /***
   * Get GA Accounts and Web Properties for Google Account
   */
  async gaAccounts(account: FirebaseFirestore.DocumentSnapshot): Promise<GAAccount[]> {
    const token = await this.provider.getToken(account);
    const data: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accountSummaries', token);

    return data.items.map(a => ({
      id: a.id,
      name: a.name,
      properties: a.webProperties ? a.webProperties.map(p => ({id: p.id, name: p.name})) : []
    }));
  }


  async gaAccountsReq(req: express.Request, res: express.Response) {
    const accounts = await this.gaAccounts(req.account);
    res.json(accounts);
  }

  /***
   * Get GA Data Sources given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaDataSources(account: FirebaseFirestore.DocumentSnapshot, gaAccountId: string, gaWebPropertyId: string) {
    const token = await this.provider.getToken(account);
    const profiles: { items: GoogleAnalyticsDataSources[] } = await this.client.request('management/accounts/' + gaAccountId + '/webproperties/' + gaWebPropertyId + '/customDataSources', token);

    return profiles.items.map(({id, name, profilesLinked}) => ({id, name, profiles: profilesLinked}));
  }

  async gaDataSourcesReq(req: express.Request, res: express.Response) {
    const dataSources = await this.gaDataSources(req.account, req.query.gaAccountId, req.query.gaWebPropertyId);
    res.json(dataSources);
  }

  /***
   * Get GA Profiles given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaProfiles(account: FirebaseFirestore.DocumentSnapshot, gaAccountId: string, gaWebPropertyId: string) {
    const token = await this.provider.getToken(account);
    const profiles: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accounts/' + gaAccountId + '/webproperties/' + gaWebPropertyId + '/profiles', token);

    return profiles.items.map(({id, name}) => ({id, name}));
  }

  async gaProfilesReq(req: express.Request, res: express.Response) {
    const profiles = await this.gaProfiles(req.account, req.query.gaAccountId, req.query.gaWebPropertyId);
    res.json(profiles);
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: { type: 'insights' | 'reviews' | 'locations', account_id: string, fields?: string[] }): Promise<DataResponse> {
    return new DataResponse([]);
  }

  /**
   * What tasks should run at a given time offset?
   */
  async getTasks(timeOffset: number | null, days?: number): Promise<InitialTask[]> {
    const imports: GoogleAnalyticsImportDocument[] = await GaImportsService.listByOffset(timeOffset);

    const dateRange = Tasker.taskDateRange(days);

    const fakeAccounts: GoogleAccount[] = imports.map(imp => ({id: imp.id}) as unknown as GoogleAccount);

    const allTasks: InitialTask[][] = await Promise.all(fakeAccounts.map(account => this.getAccountTasks(account, dateRange)));

    return allTasks.reduce((a, b) => a.concat(b), []);
  }

  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    if (!task.auxiliary) {
      await LogsService.log(GaImportsService.importRef(task.refId), 'gaImport.taskStarted');
    }
    return super.preRun(task, managerRef);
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
    return functions.https.onRequest(app)
  }

  exportOnWrite() {
    return functions.firestore
      .document('gaImports/{id}')
      .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteGAImport(this).init(snap, context));
  }

  exports(): { [p: string]: any } {
    return {
      accounts: this.exportWaterfall(),
      onWrite: this.exportOnWrite()
    };
  }
}
