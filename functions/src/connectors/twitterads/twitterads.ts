// TODO do migration when 2 steps authentication is available

// import {OAuthConnector, ProfileObj} from '../../services/oAuthConnector';
// import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
// import {OAuth} from 'oauth';
// import * as cookieParser from 'cookie-parser';
// import * as TwitterRequest from 'twitter-lite';
// import * as TwitterAdsAPI from 'twitter-ads';
// import {AuthorizationError} from '../../helpers/errors';
// import {ConfigItem} from '../../helpers/group-configs';
// import {AsyncDataResponse} from '../../helpers/async';
// import {RemoteUnZipper} from '../../helpers/remote-zip';
// import {dateRangeToDateArray} from '../../helpers/date-array/date-range-to-date-array';
// import {chunkArray} from '../../helpers/chunk-array/chunk-array';
//
// // 'account_analytics', 'campaign_analytics' deprecated
// const twitterAdsTypes = ['campaigns', 'line_items', 'promoted_tweets', 'funding_instruments', 'analytics', 'analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics'];
//
// // for line item level analytics report
// const analyticsJoin = {
//   line_items: {
//     keys: ['line_item_id'],
//     extra: {
//       campaigns: {
//         keys: ['campaign_id']
//       }
//     }
//   }
// };
//
// export class TwitterAds extends OAuthConnector {
//   title = 'Twitter Ads';
//   baseTitle = 'Twitter';
//   color = {
//     base: '#00aced',
//     contrast: 'white'
//   };
//   configMainKey = 'account_id';
//
//   apiURL: string = 'https://twitter.com/';
//
//   appsScriptIds = ['1N1VPPhjH8KA2GtGeC8xmqoSKOOdGY91WCuADq_XWxrKM-AGC1IgQd_Sd'];
//
//   dateSensitive = 44; // Can only query 45 day at a time
//   dateRangeExclusive = new Set(['analytics', 'analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'analytics_regions', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics']);
//
//   // TODO active dontFetch after getting all fields in schema
//   // dontFetch = new Set(['analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'analytics_regions']);
//   dateInvariant = new Set(['campaigns', 'line_items', 'promoted_tweets', 'funding_instruments']);
//
//   tablesPriority = ['analytics', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics'];
//   tablesJoin = {
//     analytics: analyticsJoin,
//     analytics_platforms: analyticsJoin,
//     analytics_age: analyticsJoin,
//     analytics_gender: analyticsJoin,
//     analytics_languages: analyticsJoin,
//     analytics_locations: analyticsJoin,
//     analytics_regions: analyticsJoin,
//     promoted_tweet_analytics: {
//       promoted_tweets: {
//         keys: ['promoted_tweet_id'],
//         extra: {
//           line_items: {
//             keys: ['line_item_id'],
//             extra: {
//               campaigns: {
//                 keys: ['campaign_id']
//               }
//             }
//           }
//         }
//       }
//     },
//     line_items: {
//       campaigns: {
//         keys: ['campaign_id']
//       }
//     },
//     promoted_tweets: {
//       line_items: {
//         keys: ['line_item_id'],
//         extra: {
//           campaigns: {
//             keys: ['campaign_id']
//           }
//         }
//       }
//     }
//   };
//
//   constructor(ref, zoho: ZohoSubscriptionManager) {
//     super(ref, zoho, 'twitterads');
//     this.client = new OAuth(
//       this.conf.token_host + this.conf.req_path, this.conf.token_host + this.conf.token_path,
//       this.conf.client_id, this.conf.client_secret, '1.0A', this.redirect_uri, 'HMAC-SHA1');
//   }
//
//   redirect(req, res) {
//     return cookieParser()(req, res, () => {
//       this.client.getOAuthRequestToken((error, oauthToken, oauthTokenSecret, results) => {
//         if (error) {
//           console.error('Error getting oauth request token');
//           res.status(500).json({message: 'Error getting oauth request token'})
//         } else {
//           res.cookie('state', oauthTokenSecret, {
//             maxAge: 3600000,
//             secure: true,
//             httpOnly: true,
//           });
//
//           const redirectUri = this.conf.token_host + this.conf.authorize_path + '?oauth_token=' + oauthToken;
//           console.log('Redirecting to:', redirectUri);
//           res.redirect(redirectUri);
//         }
//       });
//     });
//   }
//
//   async getAccessToken(code, grant_type = 'authorization_code', req = null) {
//
//     console.log(req.cookies.state);
//     console.log(req.query.oauth_token, req.cookies.state, req.query.oauth_verifier);
//
//     return new Promise((resolve) => {
//       this.client.getOAuthAccessToken(req.query.oauth_token, req.cookies.state, req.query.oauth_verifier, (error, oauthAccessToken, oauthAccessTokenSecret, results) => {
//         if (error) {
//           throw new Error('Error getting access token');
//         } else {
//           console.log('getOAuthAccessToken', {oauthAccessToken, oauthAccessTokenSecret, results});
//           resolve({
//             token: {
//               access_token: oauthAccessToken,
//               access_token_secret: oauthAccessTokenSecret
//             }
//           })
//         }
//       });
//     });
//   }
//
//   // Never expires, no need to refresh
//   protected async getAccountObjToken(userKey: string, account, accountRef) {
//     return {
//       token: account.token
//     };
//   }
//
//   //returns array of accounts ids and names that have ACCEPTED status
//   async accounts(access_token): Promise<Array<any>> {
//     const accounts = await this.request('accounts', access_token, 'get');
//     return accounts.filter((a: any) => a.approval_status === 'ACCEPTED').map(a => ({
//       id: a.id,
//       name: a.name
//     }));
//   }
//
//   async countries(access_token): Promise<Array<any>> {
//     const countries = await this.request('targeting_criteria/locations', access_token, 'get', {
//       location_type: 'COUNTRIES'
//     });
//     return countries.map(a => ({
//       id: a.targeting_value,
//       name: a.name
//     }));
//   }
//
//   async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
//     const [accounts, allCountries] = await Promise.all([
//       this.accounts(token.token),
//       this.countries(token.token)
//     ]);
//
//     await this.accountRef(userKey, accountId).child('accounts').set(accounts);
//
//     const countries = allCountries.filter(country => country.name !== 'United States');
//     countries.push({id: '', name: 'United States'});
//
//     return [{
//       type: 'SELECT_SINGLE',
//       name: 'account_id',
//       displayName: 'Accounts',
//       helpText: 'Select the account you want to report on',
//       options: accounts.map(a => ({label: a.name + ' (' + a.id + ')', value: a.id}))
//     }, {
//       type: 'SELECT_SINGLE',
//       name: 'country_id',
//       displayName: 'Countries',
//       helpText: 'Select the country to report on by regions',
//       integrations: {
//         ga: false
//       },
//       options: countries.map(a => ({label: a.name + ' (' + a.id + ')', value: a.id}))
//     }]
//   }
//
//   async request(path: string, access_token: any, type = null, other_params: any = {}, body: any = {}) {
//     console.info('requesting Twitter', path, access_token, type, other_params);
//
//     const twitterAdsRequest = new TwitterAdsAPI({
//       consumer_key: this.conf.client_id,
//       consumer_secret: this.conf.client_secret,
//       access_token: access_token.access_token,
//       access_token_secret: access_token.access_token_secret,
//       sandbox: false, // defaults to true
//       api_version: '6' //defaults to 2
//     });
//
//     if (!(type === 'regularAPI')) {
//       return new Promise((resolve, reject) => {
//         twitterAdsRequest[type](path, Object.keys(other_params).length > 0 ? other_params : undefined, async (error, resp, res) => {
//           if (error) {
//             console.error(error);
//             throw error.allErrors[0].message;
//           }
//
//           let json = res.data;
//
//           // pagination
//           if (res.next_cursor) {
//             console.info('in pagination');
//             const next = await this.request(path, access_token, 'get', {
//               ...other_params,
//               cursor: res.next_cursor
//             });
//             json = json.concat(next);
//           }
//
//           resolve(json);
//         });
//       });
//     }
//
//     // TODO for get profile and promoted tweets. remove when twitterads will merged into twitter
//     const twitterRequest = new TwitterRequest({
//       subdomain: 'api',
//       consumer_key: this.conf.client_id,
//       consumer_secret: this.conf.client_secret,
//       access_token_key: access_token.access_token,
//       access_token_secret: access_token.access_token_secret
//     });
//
//     try {
//       const json = await twitterRequest.get(path, Object.keys(other_params).length > 0 ? other_params : undefined);
//       delete json._headers;
//       return json;
//     } catch (e) {
//       if (e.errors.find(err => err.code === 401)) {
//         throw new AuthorizationError();
//       } else {
//         console.error(e);
//         throw new Error(e.errors[0].message);
//       }
//     }
//
//   }
//
//
//   async profile(token) {
//     return await this.request('account/verify_credentials', token, 'regularAPI', {include_email: true});
//   }
//
//
//   id(profile: ProfileObj) {
//     return profile.id_str;
//   }
//
//   // input - object of arrays. returns array of objects
//   buildData(metrics: { [key: string]: any[] }, numOfDays: number): any[] {
//     const rows = new Array(numOfDays).fill(null).map(() => ({}));
//     Object.keys(metrics).map(key => {
//       if (!metrics[key]) { // if null
//         return;
//       }
//
//       if (!Array.isArray(metrics[key])) { // if object - recursive call
//         metrics[key] = this.buildData(metrics[key] as any, numOfDays)
//       }
//
//       // if array
//       metrics[key].forEach((value, index) => rows[index][key] = value);
//     });
//     return rows;
//   }
//
//   async asyncReportStatus(userKey: string, accountId: string, config: any, reportInfo: string) {
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//     const accessToken = token.token;
//
//     const req = await this.request(`stats/jobs/accounts/${config.account_id}`, accessToken, 'get', {
//       job_ids: reportInfo
//     });
//
//     const reportStatus = req[0];
//     if (reportStatus.status === 'SUCCESS') {
//       return reportStatus;
//     }
//     return false;
//   }
//
//   async asyncReportData(userKey: string, accountId: string, config: any, reportInfo: any) {
//     const content = await new RemoteUnZipper(reportInfo.url, 'gz').load();
//     console.log('done downloading');
//
//     const report = JSON.parse(content);
//
//     const start = new Date(reportInfo.start_time);
//     const end = new Date(reportInfo.end_time);
//     end.setDate(end.getDate() - 1);
//
//     const dates = dateRangeToDateArray(start, end);
//
//     const entity = report.request.params.entity.toLowerCase();
//     const segmentation_type = report.request.params.segmentation_type ? report.request.params.segmentation_type.toLowerCase() : null;
//
//     return report.data.map(e => { // for each entity
//       return e.id_data.map(segmentData => { // for each segment
//         const metrics = segmentData.metrics; // segment metrics
//         const segmentName = segmentData.segment ? segmentData.segment.segment_name : null;
//
//         // build array of metrics for each day
//         return this.buildData(metrics, dates.length).map((datum, index) => {
//           const entityData = {};
//           entityData[entity + '_id'] = e.id;
//           if (segmentName) {
//             entityData['segmentation_type_' + segmentation_type] = segmentName;
//           }
//
//           return {
//             date: dates[index],
//             placement: report.request.params.placement,
//             ...entityData,
//             ...datum,
//           }
//         });
//       }).reduce((a, b) => a.concat(b), []);
//     }).reduce((a, b) => a.concat(b), []);
//   }
//
//   async liveData(userKey: string, accountId: string, dateRange: { start, end },
//                  config: {
//                    type: string,
//                    account_id: string,
//                    country_id?: string,
//                    fields?: string[]
//                  }): Promise<any> {
//     console.info('liveData', userKey, accountId, dateRange, config);
//
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//     const accessToken = token.token;
//
//     // data section (tables to join with)
//     switch (<any>config.type) {
//       case 'campaigns':
//         return (await this.request(`accounts/${config.account_id}/campaigns`, accessToken, 'get', {count: 1000}))
//           .map(c => {
//             c.campaign_id = c.id;
//             delete c.id;
//             c.campaign_name = c.name;
//             delete c.name;
//             return c;
//           });
//
//       case 'line_items':
//         return (await this.request(`accounts/${config.account_id}/line_items`, accessToken, 'get', {count: 1000}))
//           .map(l => ({
//             line_item_id: l.id,
//             campaign_id: l.campaign_id,
//             objective: l.objective,
//             line_item_name: l.name
//           }));
//
//       case 'promoted_tweets':
//         const promotedTweets = (await this.request(`accounts/${config.account_id}/promoted_tweets`, accessToken, 'get', {count: 1000}))
//           .map(l => ({
//             promoted_tweet_id: l.id,
//             tweet_id: l.tweet_id,
//             line_item_id: l.line_item_id,
//           }));
//
//         // get tweets
//         const tweets = (await Promise.all(chunkArray(promotedTweets, 100).map(async tweetsChunk => {
//           return await this.request('statuses/lookup', accessToken, 'regularAPI', {
//             id: tweetsChunk.map(t => t.tweet_id).join(','),
//             trim_user: true,
//             include_entities: false,
//           });
//         }))).reduce((a, b) => a.concat(b), []);
//
//         // map tweet_id -> tweet.text
//         const tweetsKeys = {};
//         tweets.forEach(t => {
//           tweetsKeys[t.id_str] = t.text;
//         });
//
//         // merge promoted tweet with its text
//         return await Promise.all(promotedTweets.map(async pt => {
//           if (pt.tweet_id in tweetsKeys) {
//             return {
//               ...pt,
//               text: tweetsKeys[pt.tweet_id]
//             }
//           } // if tweet don't returned from batch - ask for single tweet from statuses/show/ endpoint
//         }));
//
//       case 'funding_instruments':
//         return (await this.request(`accounts/${config.account_id}/funding_instruments`, accessToken, 'get', {count: 1000}))
//           .map(l => ({
//             funding_instrument_id: l.id,
//             description: l.description
//           }));
//
//       // TODO GET 'media_creative' info - we don't have an example for 'media_creative' in all users
//       // GET media_creative.account_media_id https://developer.twitter.com/en/docs/ads/campaign-management/api-reference/media-creatives
//       // GET account_media_id info https://developer.twitter.com/en/docs/ads/creatives/api-reference/account-media
//     }
//
//     // report section
//     const reportTypeName = {
//       // account_analytics: 'account',
//       // campaign_analytics: 'campaign',
//       analytics: 'line_item',
//       analytics_platforms: 'line_item',
//       analytics_age: 'line_item',
//       analytics_gender: 'line_item',
//       analytics_languages: 'line_item',
//       analytics_locations: 'line_item',
//       analytics_regions: 'line_item',
//       promoted_tweet_analytics: 'promoted_tweet',
//       creative_analytics: 'media_creative',
//       funding_analytics: 'funding_instrument',
//     };
//
//     if (!(config.type in reportTypeName)) {
//       throw new Error('Report type: ' + config.type + ' is unknown');
//     }
//
//     const breakdowns = {
//       analytics_platforms: 'PLATFORMS',
//       analytics_age: 'AGE',
//       analytics_gender: 'GENDER',
//       analytics_languages: 'LANGUAGES',
//       analytics_locations: 'LOCATIONS',
//       analytics_regions: 'REGIONS'
//     };
//
//     const dayTime = 1000 * 60 * 60 * 24;
//
//     // TODO remove when Amit will support dateSensitive in LiveData
//     // enforce limit of 45 days date range for breakdowns and 90 days for the others
//     const gap = config.type in breakdowns ? 45 : 90;
//     const earliest = new Date(dateRange.end.getTime() - gap * dayTime);
//     if (dateRange.start < earliest) {
//       throw new Error(`Date Range must be under ${gap} days`);
//     }
//
//     // for report by regions, default US
//     const country: any = {};
//     if (config.type === 'analytics_regions') {
//       if (config.country_id === '') {
//         country.country = '96683cc9126741d1';
//       } else if (config.country_id) {
//         country.country = config.country_id;
//       }
//     }
//
//     let entity;
//     // const placements = ['ALL_ON_TWITTER', 'PUBLISHER_NETWORK'];
//     const reportEntities = {
//       ALL_ON_TWITTER: [],
//       PUBLISHER_NETWORK: []
//     };
//     const jobs = [];
//
//     entity = (reportTypeName[config.type] as any).toUpperCase();
//
//     // if (<any>reportTypeName[config.type] === 'account_analytics') {
//     //   Object.keys(reportEntities).forEach(placement => {
//     //     reportEntities[placement] = [config.account_id]
//     //   });
//     // } else {
//
//     // get active entities - in date range of 90, controlled by dateSensitivity
//     const entities = await this.request(`stats/accounts/${config.account_id}/active_entities`, accessToken, 'get', {
//       entity: entity,
//       start_time: new Date(dateRange.start).toISOString().substr(0, 10) + 'T00:00:00Z',
//       end_time: new Date(dateRange.end).toISOString().substr(0, 10) + 'T00:00:00Z'
//     });
//
//     // group entities by placement
//     Object.keys(reportEntities).forEach(placement => {
//       const entitiesByPlacement = entities
//         .filter(e => e.placements.find(p => p === placement))
//         .map(e => e.entity_id);
//
//       if (entitiesByPlacement.length > 0) {
//         reportEntities[placement] = entitiesByPlacement;
//       }
//     });
//
//     // case no active entities - return empty array
//     if (reportEntities.ALL_ON_TWITTER.length === 0 && reportEntities.PUBLISHER_NETWORK.length === 0) {
//       return [];
//     }
//     // }
//
//     await Promise.all(Object.keys(reportEntities).map(async placement => {
//       // allow 20 entities per report
//       await Promise.all(chunkArray(reportEntities[placement], 20).map(async reportEntitiesChunk => {
//         const job = await this.request(`stats/jobs/accounts/${config.account_id}`, accessToken, 'post', {
//           entity: entity,
//           entity_ids: reportEntitiesChunk.join(','),
//           start_time: new Date(dateRange.start).toISOString().substr(0, 10),
//           end_time: new Date(dateRange.end).toISOString().substr(0, 10),
//           granularity: 'DAY',
//           metric_groups: 'ENGAGEMENT,BILLING,VIDEO,MEDIA,WEB_CONVERSION,MOBILE_CONVERSION',
//           placement: placement,
//           segmentation_type: breakdowns[config.type],
//           ...country
//         });
//         jobs.push(job.id_str);
//       }));
//     }));
//
//     return new AsyncDataResponse(jobs);
//
//   }
//
//   queries(profile: ProfileObj) {
//     const accounts = profile.accounts;
//     if (!accounts) {
//       return {};
//     }
//
//     const configs = accounts.map(a => ({account_id: a.id}));
//
//     const reports: any = {};
//     twitterAdsTypes.forEach(t => reports[t] = configs);
//
//     const regionsConfigs = configs.map(c => ({...c, country_id: ''}));
//     reports.analytics_regions = regionsConfigs;
//
//     return reports;
//   }
// }
