// import {ProfileObj} from '../../services/oAuthConnector';
// import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
// import fetch from 'node-fetch';
// import {ConfigItem} from '../../helpers/group-configs';
// import {LinkedIn} from './linkedIn';
// import {cachedMethod} from '../../helpers/cached-method';
// import {queryString} from '../../helpers/query-string';
// import {chunkArray} from '../../helpers/chunk-array/chunk-array';
// import {AuthorizationError} from '../../helpers/errors';
//
// const follower = {
//   'followerCountsByAssociationType': {name: 'associationType', map: 'associationType'},
//   'followerCountsByRegion': {name: 'region', map: 'regions'},
//   'followerCountsBySeniority': {name: 'seniority', map: 'seniorities'},
//   'followerCountsByIndustry': {name: 'industry', map: 'industries'},
//   'followerCountsByStaffCountRange': {name: 'staffCountRange', map: 'staffCountRange'},
//   'followerCountsByFunction': {name: 'function', map: 'functions'},
//   'followerCountsByCountry': {name: 'country', map: 'countries'}
// };
// const page = {
//   'pageStatisticsByRegion': {name: 'region', map: 'regions'},
//   'pageStatisticsBySeniority': {name: 'seniority', map: 'seniorities'},
//   'pageStatisticsByIndustry': {name: 'industry', map: 'industries'},
//   'pageStatisticsByStaffCountRange': {name: 'staffCountRange', map: 'staffCountRange'},
//   'pageStatisticsByFunction': {name: 'function', map: 'functions'},
//   'pageStatisticsByCountry': {name: 'country', map: 'countries'},
//   'totalPageStatistics': {name: 'total', map: 'total'}
// };
//
// const videoMetrics = ['VIDEO_VIEW', 'VIEWER', 'TIME_WATCHED', 'TIME_WATCHED_FOR_VIDEO_VIEWS'];
//
// const linkedinCompaniesTypes = ['lifetime_follower', 'lifetime_page', 'lifetime_share', 'daily_follower', 'daily_page', 'daily_share', 'posts', 'video'];
//
// export class LinkedInCompanies extends LinkedIn {
//   title = 'LinkedIn Analytics';
//   configMainKey = 'company_urn';
//
//   timeTravel = {
//     lifetime_follower: ['date', ['company_urn']],
//     lifetime_page: ['date', ['company_urn']],
//     lifetime_share: ['date', ['company_urn']],
//     posts: ['date', ['ugc_urn']],
//     video: ['date', ['ugc_urn']]
//   };
//
//   tablesPriority = ['daily_share', 'daily_follower', 'daily_page'];
//   dateRangeExclusive = new Set(['daily_follower', 'daily_page', 'daily_share']);
//
//   appsScriptIds = ['1IhSoKPGEUrpjCrKQqF_qN0mn5Gdpnz7sSd9D5Cn1yqupHE9FSGXVAQUm'];
//
//
//   constructor(ref, zoho: ZohoSubscriptionManager, service = 'companies') {
//     super(ref, zoho, service);
//   }
//
//   async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
//     const companies = await this.companies(token.token.access_token);
//     await this.accountRef(userKey, accountId).child('companies').set(companies);
//     return [{
//       type: 'SELECT_SINGLE',
//       name: 'company_urn',
//       displayName: 'Company',
//       helpText: 'Select the company you want to report on',
//       options: companies.map(a => ({label: `${a.name} (${a.urn.split(':')[2]} - ${a.id})`, value: a.urn}))
//     }]
//   }
//
//   async request(path: string, access_token: string, type = null, other_params: any = {}, use_string_params = false) {
//     const url = use_string_params ? this.apiURL + path : this.apiURL + path + '?' + queryString(other_params);
//     const headers = type === 'ugc' || type === 'ugc_paging' ? {
//       'authorization': 'Bearer ' + access_token,
//       'x-restli-protocol-version': '2.0.0'
//     } : {'authorization': 'Bearer ' + access_token};
//
//     console.info('requesting LinkedIn Companies', url, access_token, type, other_params, headers);
//
//     const res = await fetch(url, {headers});
//     const json = await res.json();
//
//     if (!res.ok) {
//       console.error(res.headers);
//       console.error(json);
//       if (json.status === 401) {
//         throw new AuthorizationError(json.message);
//       }
//       throw new Error(json.status + ' - ' + json.message);
//     }
//
//     // pagination
//     let link, next;
//
//     switch (type) {
//       case 'daily_follower':
//       case 'daily_page':
//       case 'daily_share':
//         link = json.paging.links.find(l => l.rel === 'next');
//         if (link) { // weird share pagination
//           console.log(json);
//           throw new Error('in daily weird pagination');
//         }
//         break;
//       case 'ugc':
//       case 'ugc_paging':
//         link = json.paging.links.find(l => l.rel === 'next');
//         if (link) { // weird share pagination
//           console.info('in pagination');
//           const newPath = link.href.split('?')[1];
//           next = await this.request('/v2/ugcPosts' + '?' + newPath, access_token, 'ugc_paging', {}, true);
//           json.elements = json.elements.concat(next.elements);
//         }
//         break;
//       case 'share_socialActions':
//       case 'ugc_videoAnalytics':
//         break;
//       default:
//         if ('paging' in json) {
//           if (json.elements.length === json.paging.count) { // regular pagination
//             console.info('in pagination');
//             other_params.count = json.paging.count;
//             other_params.start = json.paging.start + json.paging.count;
//             next = await this.request(path, access_token, type, other_params);
//             json.elements = json.elements.concat(next.elements);
//           }
//         }
//     }
//
//     return json;
//   }
//
//   //returns array of companies URN's and names that user is approved admin
//   async companies(access_token: string): Promise<Array<any>> {
//     const companies = await this.request('/v2/organizationalEntityAcls', access_token, 'companies', {q: 'roleAssignee'});
//     return Promise.all(companies.elements.filter((o: any) => o.role === 'ADMINISTRATOR' && o.state === 'APPROVED').map(async o => {
//       const urn = o.organizationalTarget;
//       const companyData = await this.request(`/v2/organizations/${urn.split(':').pop()}`, access_token, 'company data');
//       return {
//         urn,
//         id: companyData.id,
//         name: companyData.vanityName
//       }
//     }));
//   }
//
//   // URN String = URN name
//   async dictionary(access_token: string, map) {
//     const dictionary = {};
//     let entities;
//
//     switch (map) {
//       // dictionary path 1
//       case 'seniorities':
//       case 'industries':
//       case 'functions':
//         entities = (await this.request(`/v2/${map}`, access_token, map)).elements;
//         entities.forEach(p => dictionary[p['$URN']] = p.name.localized.en_US);
//         break;
//       // dictionary path 2
//       case 'regions':
//       case 'countries':
//         entities = (await this.request(`/v2/${map}`, access_token, map)).elements;
//         entities.forEach(p => dictionary[p['$URN']] = p.name.value);
//         break;
//     }
//     return dictionary;
//   }
//
//   buildFollowerData(followerResponse, type, dictionary = null) {
//     const data = {organic: {}, paid: {}, total: {}};
//     followerResponse.forEach(entity => {
//       // get name by URN (entity[type]) from Dictionary
//       let name;
//       if (type === 'associationType' || type === 'staffCountRange') {
//         name = entity[type] ? entity[type] : '';
//       } else {
//         name = dictionary[entity[type]];
//       }
//
//       data.organic[name] = entity.followerCounts.organicFollowerCount;
//       data.paid[name] = entity.followerCounts.paidFollowerCount;
//       data.total[name] = entity.followerCounts.organicFollowerCount + entity.followerCounts.paidFollowerCount;
//
//       // delete objects with value 0
//       Object.keys(data).forEach(k => {
//         if (data[k][name] === 0) {
//           delete data[k][name];
//         }
//       })
//     });
//
//     Object.keys(data).forEach(k =>
//       data[k] = Object.keys(data[k]).length > 0 ? JSON.stringify(data[k]) : null);
//
//     return data;
//   }
//
//   buildPagesData(pageResponse, type, dictionary = null) {
//     const viewsData = {};
//     const clicksData = {};
//     pageResponse.forEach(entity => {
//       // get name by URN (entity[type]) from Dictionary
//       const name = type === 'staffCountRange' ? entity[type] : dictionary[entity[type]];
//
//       // Views
//       Object.keys(entity.pageStatistics.views).forEach(key => {
//         if (!(key in viewsData)) {
//           viewsData[key] = {};
//         }
//         // add the name value to the key
//         const dViews = entity.pageStatistics.views[key]['pageViews'];
//         if (dViews > 0) {
//           viewsData[key][name] = dViews;
//         }
//       });
//
//       // Clicks (no clicks data in tested account and in the documentation. But 'totalPageStatistics' have clicks. So I wrote this 'if' in any case)
//       if ('clicks' in entity.pageStatistics) {
//         Object.keys(entity.pageStatistics.clicks).forEach(key => {
//           if (!(key in clicksData)) {
//             clicksData[key] = {};
//           }
//           // add the name value to the key
//           const dClicks = entity.pageStatistics.clicks[key];
//           if (dClicks > 0) {
//             clicksData[key][name] = dClicks;
//           }
//         });
//       }
//     });
//
//     // views
//     Object.keys(viewsData).forEach(k =>
//       viewsData[k] = Object.keys(viewsData[k]).length > 0 ? JSON.stringify(viewsData[k]) : null);
//
//     // clicks
//     if (Object.keys(clicksData).length > 0) {
//       Object.keys(clicksData).forEach(k =>
//         clicksData[k] = Object.keys(clicksData[k]).length > 0 ? JSON.stringify(clicksData[k]) : null);
//     }
//
//     return {clicks: clicksData, views: viewsData};
//   }
//
//   buildPagesDailyData(pageDailyRes) {
//     return pageDailyRes.map(j => {
//       // clicks
//       const mobileClicks = {};
//       j.totalPageStatistics.clicks.mobileCustomButtonClickCounts.forEach(e => mobileClicks[e.customButtonType] = e.clicks);
//       delete j.totalPageStatistics.clicks.mobileCustomButtonClickCounts;
//       j.totalPageStatistics.clicks.mobileCustomButtonClickCounts = mobileClicks;
//       const desktopClick = {};
//       j.totalPageStatistics.clicks.desktopCustomButtonClickCounts.forEach(e => desktopClick[e.customButtonType] = e.clicks);
//       delete j.totalPageStatistics.clicks.desktopCustomButtonClickCounts;
//       j.totalPageStatistics.clicks.desktopCustomButtonClickCounts = desktopClick;
//
//       // views
//       const metrics = j.totalPageStatistics.views;
//       Object.keys(metrics).forEach(key => {
//         metrics[key].total = metrics[key].pageViews + metrics[key].uniquePageViews;
//       });
//       return j;
//     });
//   }
//
//   // remove .pageViews
//   pageViewsRemove(views: Object) {
//     Object.keys(views).forEach(key => {
//       views[key] = views[key]['pageViews'];
//     });
//   }
//
//
//   async liveData(userKey: string, accountId: string, dateRange: { start, end },
//                  config: {
//                    type: 'lifetime_follower' | 'lifetime_page' | 'lifetime_share' | 'daily_follower' | 'daily_page' | 'daily_share' | 'share' | 'video' | 'posts',
//                    company_urn: string,
//                    fields?: string[]
//                  }): Promise<any[]> {
//     console.info('liveData', userKey, accountId, dateRange, config);
//
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//     const accessToken = token.token.access_token;
//
//     const dayTime = 1000 * 60 * 60 * 24;
//
//     const today = new Date();
//     let res, report, metrics, entitiesDictionary;
//
//     const brand = config.company_urn.split(':')[2];
//
//     switch (config.type) {
//       case 'lifetime_follower':
//       case 'lifetime_page':
//       case 'lifetime_share':
//         switch (config.type) {
//           case 'lifetime_follower':
//             res = (await this.request('/v2/organizationalEntityFollowerStatistics', accessToken, 'lifetime_follower', {
//               q: 'organizationalEntity',
//               organizationalEntity: config.company_urn
//             })).elements[0];
//
//             report = {};
//             await Promise.all(Object.keys(follower).map(async type => {
//               const {name, map} = follower[type];
//               if (type in res) {
//                 entitiesDictionary = await cachedMethod(map, () => this.dictionary(accessToken, map));
//                 report[type] = this.buildFollowerData(res[type], name, entitiesDictionary);
//               }
//             }));
//
//             // calculate total followers
//             const totalObj = report.followerCountsByAssociationType.total ? JSON.parse(report.followerCountsByAssociationType.total) : {};
//             report['totalFollowerStatistics'] = Object.keys(totalObj).map(k => totalObj[k]).reduce((a, b) => a + b, 0);
//             break;
//           case 'lifetime_page':
//             switch (brand) {
//               case 'organization':
//                 res = (await this.request('/v2/organizationPageStatistics', accessToken, 'lifetime_page', {
//                   q: 'organization',
//                   organization: config.company_urn
//                 })).elements[0];
//                 break;
//               case 'organizationBrand':
//                 res = (await this.request('/v2/brandPageStatistics', accessToken, 'lifetime_page', {
//                   q: 'brand',
//                   brand: config.company_urn
//                 })).elements[0];
//                 break;
//             }
//
//             report = {};
//             await Promise.all(Object.keys(page).map(async type => {
//               const {name, map} = page[type];
//               if (type in res) {
//                 entitiesDictionary = await cachedMethod(map, () => this.dictionary(accessToken, map));
//                 if (type === 'totalPageStatistics') {
//                   report[type] = res[type];
//                   this.pageViewsRemove(report[type].views);
//                 } else {
//                   report[type] = this.buildPagesData(res[type], name, entitiesDictionary);
//                 }
//               }
//             }));
//             break;
//           case 'lifetime_share':
//             report = (await this.request('/v2/organizationalEntityShareStatistics', accessToken, 'lifetime_share', {
//               q: 'organizationalEntity',
//               organizationalEntity: config.company_urn
//             })).elements[0].totalShareStatistics;
//             break;
//         }
//
//         return [{
//           company_urn: config.company_urn,
//           date: today.toISOString().substr(0, 10) + ' 00:00:00',
//           ...report
//         }];
//
//       case 'daily_follower':
//       case 'daily_page':
//       case 'daily_share':
//         // can fetch daily only 12 months back from today
//         const earliest = new Date(today.getTime() - 365 * dayTime);
//         if (dateRange.start < earliest) {
//           dateRange.start = earliest;
//         }
//         // can fetch daily until 2 days from today
//         const latest = new Date(today.getTime() - dayTime);
//         if (dateRange.end > latest) {
//           dateRange.end = latest;
//         }
//         // for error: End time must be greater than start time by at least one multiple of the granularity type [DAY]
//         if (dateRange.start.toISOString().substr(0, 10) === dateRange.end.toISOString().substr(0, 10)) {
//           return [];
//         }
//         if (dateRange.start > dateRange.end) {
//           return [];
//         }
//
//         switch (config.type) {
//           case 'daily_follower':
//             res = (await this.request('/v2/organizationalEntityFollowerStatistics', accessToken, 'daily_follower', {
//               q: 'organizationalEntity',
//               organizationalEntity: config.company_urn,
//               'timeIntervals.timeGranularityType': 'DAY',
//               'timeIntervals.timeRange.start': dateRange.start.getTime(),
//               'timeIntervals.timeRange.end': dateRange.end.getTime()
//             })).elements;
//
//             return res.map(datum => {
//               return {
//                 date: new Date(datum.timeRange.start),
//                 company_urn: config.company_urn,
//                 organic: datum.followerGains.organicFollowerGain,
//                 paid: datum.followerGains.paidFollowerGain,
//                 total: datum.followerGains.organicFollowerGain + datum.followerGains.paidFollowerGain
//               }
//             });
//           case 'daily_page':
//             switch (brand) {
//               case 'organization':
//                 res = (await this.request('/v2/organizationPageStatistics', accessToken, 'daily_page', {
//                   q: 'organization',
//                   organization: config.company_urn,
//                   'timeIntervals.timeGranularityType': 'DAY',
//                   'timeIntervals.timeRange.start': dateRange.start.getTime(),
//                   'timeIntervals.timeRange.end': dateRange.end.getTime()
//                 })).elements;
//                 break;
//               // TODO - fetch days with empty data (as in the api example - weird), linkedin support...
//               case 'organizationBrand':
//                 return [];
//             }
//
//             report = this.buildPagesDailyData(res);
//
//             return res.map(datum => {
//               return {
//                 date: new Date(datum.timeRange.start),
//                 company_urn: config.company_urn,
//                 ...datum.totalPageStatistics
//               }
//             });
//           case 'daily_share':
//             res = (await this.request('/v2/organizationalEntityShareStatistics', accessToken, 'daily_share', {
//               q: 'organizationalEntity',
//               organizationalEntity: config.company_urn,
//               'timeIntervals.timeGranularityType': 'DAY',
//               'timeIntervals.timeRange.start': dateRange.start.getTime(),
//               'timeIntervals.timeRange.end': dateRange.end.getTime()
//             })).elements;
//
//             return res.map(datum => {
//               return {
//                 date: new Date(datum.timeRange.start),
//                 company_urn: config.company_urn,
//                 ...datum.totalShareStatistics
//               }
//             });
//           default:
//             throw new Error('Must supply type');
//         }
//
//       case 'posts':
//         // get video data (without metrics)
//         res = (await this.request('/v2/ugcPosts', accessToken, 'ugc', {
//           q: 'authors',
//           authors: `List(${config.company_urn})`,
//           count: 100
//         })).elements;
//
//         // get metrics by shares
//         const postsIds = res.map(post => post.id);
//         // got timeout with 960 ids in one time - so chunkArray
//         metrics = await Promise.all(chunkArray(postsIds, 100).map(async ids => {
//           return (await this.request('/v2/socialActions', accessToken, 'share_socialActions', {
//             ids,
//           })).results;
//         }));
//
//         let postsMetrics = {};
//         metrics.forEach(chunk => postsMetrics = {...postsMetrics, ...chunk});
//
//         return res.map(datum => {
//           // post main media
//           const content = datum.specificContent['com.linkedin.ugc.ShareContent'];
//           // console.log('media', media)
//           let main_media_url = null;
//           let main_media_image = null;
//           if (content.media.length > 0 && content.media[0].thumbnails.length > 0) {
//             main_media_url = content.media[0].originalUrl;
//             main_media_image = content.media[0].thumbnails[0].url;
//           }
//
//           return {
//             company_urn: config.company_urn,
//             ugc_urn: datum.id,
//             date: new Date(datum.created.time),
//             lastModified: new Date(datum.lastModified.time),
//             shareCommentary: datum.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary.text,
//             shareMediaCategory: datum.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,
//             main_media_url,
//             main_media_image,
//             metrics: postsMetrics[datum.id]
//           }
//         });
//
//       case 'video':
//         // TODO currently lifetime. daily report problem #279
//         // get video data (without metrics)
//         let shareVideo = (await this.request('/v2/ugcPosts', accessToken, 'ugc', {
//           q: 'authors',
//           authors: `List(${config.company_urn})`,
//           count: 100
//         })).elements;
//
//         shareVideo = shareVideo.filter(element => element.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory === 'VIDEO');
//
//         // report only videos in date range
//         const shareVideoRes = shareVideo.filter(element => {
//           const creatDate = new Date(element.created.time);
//           return creatDate > dateRange.start && creatDate < dateRange.end
//         });
//
//         const shareVideoResMetrics = (await Promise.all(shareVideoRes.map(async video => {
//           metrics = (await Promise.all(videoMetrics.map(async metric => {
//             const videoMetric = (await this.request('/v2/videoAnalytics', accessToken, 'ugc_videoAnalytics', {
//               q: 'entity',
//               entity: `${video.id}`,
//               type: metric
//             })).elements[0];
//             return videoMetric ? {[videoMetric['statisticsType']]: videoMetric.value} : {};
//           }))).reduce((a, o) => Object.assign(a, o), {});
//           return {[video.id]: metrics};
//         }))).reduce((a, o) => Object.assign(a, o), {});
//
//
//         return shareVideoRes.map(v => {
//           const shareCommentary = v.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary;
//           if ('attributes' in shareCommentary) {
//             delete shareCommentary.attributes
//           }
//
//           return {
//             company_urn: config.company_urn,
//             ugc_urn: v.id,
//             date: new Date(v.created.time),
//             lastModified: new Date(v.lastModified.time),
//             shareCommentary,
//             shareMediaCategory: v.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,
//             metrics: shareVideoResMetrics[v.id]
//           }
//         });
//
//       default:
//         throw new Error('Must supply type');
//     }
//   }
//
//   queries(profile: ProfileObj) {
//     const companies = profile.companies;
//     if (!companies) {
//       return {};
//     }
//
//     const configs = companies.map(a => ({company_urn: a.urn}));
//
//     const reports = {};
//     linkedinCompaniesTypes.forEach(t => reports[t] = configs);
//
//     return reports;
//   }
// }
