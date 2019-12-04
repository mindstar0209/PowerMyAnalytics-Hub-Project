import {AsyncDataResponse, DataConnector} from '../base/base.connector';

import {GoogleAPIClient} from './google.helper';
import {googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {ProviderAccountDocument} from '../base/account.document';
import * as express from 'express';
import * as cors from 'cors';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import * as functions from 'firebase-functions';
import {accountMiddleware} from '../../http/middlewares/account.middleware';
import {GAAccount} from '../../../../shared/interfaces/google-analytics.interface';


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


export abstract class DataImporter<T extends ProviderAccountDocument = ProviderAccountDocument> extends DataConnector<T> {

}

export class GoogleAnalyticsImporter extends DataImporter<GoogleAccount> {
  title = 'Google Analytics Importer';

  noOverride = new Set(['imports']); // Don't delete jobs from the database
  dateSensitive = 30; // Create tasks 30 days max at a time
  includeQuery = false;

  client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.main);

  constructor() {
    super('google_analytics', new GoogleOAuthProvider());
  }

  /***
   * Get GA Accounts and Web Properties for Google Account
   */
  async gaAccounts(req: express.Request, res: express.Response) {
    try {
      const token = await this.provider.getToken(req.account);
      const data: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accountSummaries', token);

      const accounts: GAAccount[] = data.items.map(a => ({
        id: a.id,
        name: a.name,
        properties: a.webProperties ? a.webProperties.map(p => ({id: p.id, name: p.name})) : []
      }));
      res.json(accounts);
    } catch (e) {
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }

  /***
   * Get GA Data Sources given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaDataSources(req: express.Request, res: express.Response) {
    try {
      const token = await this.provider.getToken(req.account);
      const profiles: { items: GoogleAnalyticsDataSources[] } = await this.client.request('management/accounts/' + req.query.gaAccountId + '/webproperties/' + req.query.gaWebPropertyId + '/customDataSources', token);

      res.json(profiles.items.map(({id, name, profilesLinked}) => ({id, name, profiles: profilesLinked})));
    } catch (e) {
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }

  /***
   * Get GA Profiles given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
   */
  async gaProfiles(req: express.Request, res: express.Response) {
    try {
      const token = await this.provider.getToken(req.account);
      const profiles: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accounts/' + req.query.gaAccountId + '/webproperties/' + req.query.gaWebPropertyId + '/profiles', token);

      res.json(profiles.items.map(({id, name}) => ({id, name})));
    } catch (e) {
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }


  async reportData(account: GoogleAccount, dateRange: DateRange, config: { type: 'insights' | 'reviews' | 'locations', account_id: string, fields?: string[] }): Promise<any[] | AsyncDataResponse> {
    return [];
  }

  queries(account: GoogleAccount): { [key: string]: { account_id: string }[] } {
    return {}
  }

  exportWaterfall() {
    const waterfallApp = express();
    waterfallApp.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    waterfallApp.use(authMiddleware); // Add authorization
    waterfallApp.use(organizationMiddleware); // Validate organization
    waterfallApp.use(accountMiddleware); // Validate Account
    waterfallApp.use(permissionMiddleware(RoleAction.ViewGAAccounts)); // Validate permission
    waterfallApp.get('/', this.gaAccounts.bind(this));
    waterfallApp.get('/data-sources', this.gaDataSources.bind(this));
    waterfallApp.get('/profiles', this.gaProfiles.bind(this));
    return functions.https.onRequest(waterfallApp)
  }

  exports(): { [p: string]: any } {
    return {
      accounts: this.exportWaterfall()
    };
  }
}
