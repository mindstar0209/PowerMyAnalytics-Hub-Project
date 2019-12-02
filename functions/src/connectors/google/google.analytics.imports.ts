// import {AsyncDataResponse, DataConnector} from '../base/base.connector';
//
// import {GoogleAPIClient} from './google.helper';
// import {googleAuthenticationConfig} from './google.config';
// import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
// import {DateRange} from '../../../../shared/interfaces/date-range';
// import {ProviderAccountDocument} from '../base/account.document';
// import {Request, Response} from 'express';
//
//
// export interface GoogleAnalyticsAccounts {
//   id: string;
//   name: string;
//   webProperties: { id: string; name: string }[]
// }
//
// export interface GoogleAnalyticsDataSources {
//   id: string;
//   name: string;
//   profilesLinked: string[]
// }
//
// // const METRICS = ['adCost', 'adClicks', 'impressions'];
//
//
// export abstract class DataImporter<T extends ProviderAccountDocument = ProviderAccountDocument> extends DataConnector<T> {
//
// }
//
// export class GoogleAnalyticsImporter extends DataImporter<GoogleAccount> {
//   title = 'Google Analytics Importer';
//
//   noOverride = new Set(['imports']); // Don't delete jobs from the database
//   dateSensitive = 30; // Create tasks 30 days max at a time
//   includeQuery = false;
//
//   client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.main);
//
//   constructor() {
//     super('google_analytics', new GoogleOAuthProvider());
//   }
//
//   /***
//    * Get GA Accounts and Web Properties for Google Account
//    */
//   async gaAccounts(req: Request, res: Response) {
//     try {
//       const accounts: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accountSummaries', req.account.token);
//
//       res.json(accounts.items.map(a => ({
//         id: a.id,
//         name: a.name,
//         properties: a.webProperties ? a.webProperties.map(p => ({id: p.id, name: p.name})) : []
//       })));
//     } catch (e) {
//       res.status(500).json({message: e.message});
//     }
//   }
//
//   /***
//    * Get GA Data Sources given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
//    */
//   async gaDataSources(req: Request, res: Response) {
//     try {
//       const profiles: { items: GoogleAnalyticsDataSources[] } = await this.client.request('management/accounts/' + req.query.gaAccountId + '/webproperties/' + req.query.gaWebPropertyId + '/customDataSources', req.account.token);
//
//       res.json(profiles.items.map(({id, name, profilesLinked}) => ({id, name, profiles: profilesLinked})));
//     } catch (e) {
//       res.status(500).json({message: e.message});
//     }
//   }
//
//   /***
//    * Get GA Profiles given Account (gaAccountId) and Web Property (gaWebPropertyId) for Google Account
//    */
//   async gaProfiles(req: Request, res: Response) {
//     try {
//       const profiles: { items: GoogleAnalyticsAccounts[] } = await this.client.request('management/accounts/' + req.query.gaAccountId + '/webproperties/' + req.query.gaWebPropertyId + '/profiles', req.account.token);
//
//       res.json(profiles.items.map(({id, name}) => ({id, name})));
//     } catch (e) {
//       res.status(500).json({message: e.message});
//     }
//   }
//
//
//   async reportData(account: GoogleAccount, dateRange: DateRange, config: { type: 'insights' | 'reviews' | 'locations', account_id: string, fields?: string[] }): Promise<any[] | AsyncDataResponse> {
//     return [];
//   }
//
//   queries(account: GoogleAccount): { [key: string]: { account_id: string }[] } {
//     return {}
//   }
// }
