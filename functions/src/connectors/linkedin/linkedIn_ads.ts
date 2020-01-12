// import {ProfileObj} from '../../services/oAuthConnector';
// import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
// import fetch from 'node-fetch';
// import {ConfigItem} from '../../helpers/group-configs';
// import {LinkedIn} from './linkedIn';
// import {queryString} from '../../helpers/query-string';
// import {dayString} from '../../helpers/date-string';
// import * as url from 'url';
// import * as util from 'util';
// import {
//   canSplitDateRange,
//   equallySplitDateRange
// } from '../../helpers/split-date-range/equally-split-date-range';
// import {AuthorizationError} from '../../helpers/errors';
//
// const linkedInAdsTypes = ['company', 'account', 'share', 'campaign', 'creative', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company'];
// const linkedInAdsByCampaignTypes = ['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns'];
//
// const campaignType = ['TEXT_AD', 'SPONSORED_UPDATES', 'SPONSORED_INMAILS', 'DYNAMIC'];
// const companySizeMap = {
//   SIZE_1: '1',
//   SIZE_2_TO_10: '2-10',
//   SIZE_11_TO_50: '11-50',
//   SIZE_51_TO_200: '51-200',
//   SIZE_201_TO_500: '201-500',
//   SIZE_501_TO_1000: '501-1,000',
//   SIZE_1001_TO_5000: '1,001-5,000',
//   SIZE_5001_TO_10000: '5,001-10,000',
//   SIZE_10001_OR_MORE: '10,001+'
// };
//
// export class LinkedInAds extends LinkedIn {
//   title = 'LinkedIn Ads';
//   configMainKey = 'account_urn';
//
//   tablesPriority = ['campaign', 'creative', 'account', 'company', 'share', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company']; // Non-Demographic tables first
//   dontFetch = new Set(['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns']);
//
//   googleAnalyticsConfig = {
//     date: [this.dateColumn],
//     source: ['utm_source'],
//     medium: ['utm_medium'],
//     campaign: ['utm_campaign', 'campaign_name'],
//     adContent: ['utm_content'],
//     keyword: ['utm_term'],
//     adDestinationUrl: ['destination_url'],
//     adCost: ['costInLocalCurrency'],
//     adClicks: ['clicks'],
//     impressions: ['impressions']
//   };
//
//   appsScriptIds = ['1FaLQVxKGHGR_PJPbH6CRGezOfSnbbBr0pkPmvbfpZrgcZk3Iskkub0jL'];
//
//   useRequestedConfig = false;
//
//   constructor(ref, zoho: ZohoSubscriptionManager, service = 'ads') {
//     super(ref, zoho, service);
//   }
//
//
//   async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
//     const accounts = await this.accounts(token.token.access_token);
//
//     await this.accountRef(userKey, accountId).child('accounts').set(accounts);
//
//     return [{
//       type: 'SELECT_SINGLE',
//       name: 'account_urn',
//       displayName: 'Accounts',
//       helpText: 'Select the account you want to report on',
//       options: accounts.map(a => ({label: a.name + ' (' + a.id + ')', value: a.urn}))
//     }]
//   }
//
//   dateFormat(date: Date, name: string) {
//     return {
//       ['dateRange.' + name + '.day']: date.getDate(),
//       ['dateRange.' + name + '.month']: date.getMonth() + 1,
//       ['dateRange.' + name + '.year']: date.getFullYear()
//     };
//   }
//
//   async request(path: string, access_token: string, type = null, other_params: any = {}, use_string_params = false) {
//     const reqUrl = this.apiURL + path + '?' + queryString(other_params);
//     const headers = {'authorization': 'Bearer ' + access_token};
//
//     console.info('requesting LinkedIn Ads', reqUrl, access_token, type, other_params, headers);
//
//     const res = await fetch(reqUrl, {headers});
//     const json = await res.json();
//
//     if (json.status === 400 && json.message === 'The request returns too much data. Try reducing the amount of data returned by requesting fewer metrics, or by batching with a smaller date range or number of search entities.') {
//       const dateRangeStart = new Date(other_params['dateRange.start.year'], other_params['dateRange.start.month'] - 1, other_params['dateRange.start.day']);
//       const dateRangeEnd = new Date(other_params['dateRange.end.year'], other_params['dateRange.end.month'] - 1, other_params['dateRange.end.day']);
//
//       let reports;
//       if (dateRangeStart && dateRangeEnd && canSplitDateRange(dateRangeStart, dateRangeEnd)) {
//         const dateRanges = equallySplitDateRange(dateRangeStart, dateRangeEnd);
//
//         console.info('Data limit reached. Splitting request by date', dateRanges);
//
//         reports = await Promise.all(dateRanges.map(({start, end}) =>
//           this.request(path, access_token, type, {
//             ...other_params,
//             ...this.dateFormat(start, 'start'),
//             ...this.dateFormat(end, 'end'),
//           })));
//
//         return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
//       } else { // narrowing by campaignType
//         console.log('in narrowing');
//         reports = await Promise.all(campaignType.map(async t => {
//           return await this.request(path, access_token, type, {
//             ...other_params,
//             campaignType: t
//           })
//         }));
//
//         return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
//       }
//     }
//
//     if (res.status !== 200) {
//       console.error('Failing request', reqUrl, access_token, type, other_params, headers);
//       if (json.status === 401) {
//         throw new AuthorizationError(json.message);
//       }
//       throw new Error('Error ' + res.status + ': ' + json.message);
//     }
//
//     return json;
//   }
//
//   //returns array of accounts URN's and names that have ACTIVE status
//   async accounts(access_token: string): Promise<Array<any>> {
//     const accounts = await this.request('/v2/adAccountsV2', access_token, 'accounts', {
//       q: 'search',
//       'search.status.values[0]': 'ACTIVE'
//     });
//     const reducedAccounts = accounts.elements.map(a => {
//       return {
//         urn: `urn:li:sponsoredAccount:${a.id}`,
//         id: a.id,
//         name: a.name
//       }
//     });
//
//     const campaigns = await this.campaigns(access_token, reducedAccounts);
//
//     return reducedAccounts.map(a => ({...a, campaigns: campaigns[a.urn] || null}))
//   }
//
//   //returns array of all accounts campaigns and that have ACTIVE status
//   async campaigns(access_token: string, accounts: Array<any>): Promise<any> {
//     const accountsParams = {};
//     accounts.forEach((a, index) => {
//       accountsParams[`search.account.values[${index}]`] = a.urn;
//     });
//
//     const campaigns = await this.request('/v2/adCampaignsV2', access_token, 'campaigns', {
//       q: 'search',
//       'search.status.values[0]': 'ACTIVE',
//       ...accountsParams
//     });
//
//     const campaignByAccount = {};
//     campaigns.elements.forEach(campaign => {
//       if (campaignByAccount[campaign.account]) {
//         campaignByAccount[campaign.account].push({urn: `urn:li:sponsoredCampaign:${campaign.id}`, name: campaign.name})
//       } else {
//         campaignByAccount[campaign.account] = [{urn: `urn:li:sponsoredCampaign:${campaign.id}`, name: campaign.name}]
//       }
//     });
//
//     return campaignByAccount;
//   }
//
//   utmApdate(datum, destinationUrl) {
//     datum.destination_url = destinationUrl;
//     // destinationUrl not always contains utm data.
//     if (destinationUrl) {
//       const params = new url.URLSearchParams(url.parse(destinationUrl).query);
//       datum.utm_source = params.get('utm_source') || null;
//       datum.utm_medium = params.get('utm_medium') || null;
//       datum.utm_campaign = params.get('utm_campaign') || null;
//       datum.utm_term = params.get('utm_term') || null;
//       datum.utm_content = params.get('utm_content') || null;
//     }
//   }
//
//   async liveData(userKey: string, accountId: string, dateRange: { start, end },
//                  config: {
//                    type: string,
//                    account_urn: string,
//                    campaign_urn?: string,
//                    fields?: string[]
//                  }): Promise<any[]> {
//     console.info('liveData', userKey, accountId, dateRange, config);
//
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//     const accessToken = token.token.access_token;
//
//
//     const today = new Date();
//     const dayTime = 1000 * 60 * 60 * 24;
//     let earliest = null;
//
//     let isCampaigns = false;
//
//     const type = (config.type as any).toUpperCase();
//     // data availability
//     switch (type) {
//       // Non-Demographic DAILY: 10 years
//       case 'COMPANY':
//       case 'ACCOUNT':
//       case 'SHARE':
//       case 'CAMPAIGN':
//       case 'CREATIVE':
//       case 'CAMPAIGN_GROUP':
//       case 'CONVERSION':
//       case 'SERVING_LOCATION':
//       case 'CARD_INDEX':
//         earliest = new Date(today.getTime() - 365 * 10 * dayTime);
//         break;
//       // Demographic DAILY: 6 month
//       case 'MEMBER_COMPANY_SIZE':
//       case 'MEMBER_INDUSTRY':
//       case 'MEMBER_SENIORITY':
//       case 'MEMBER_JOB_TITLE':
//       case 'MEMBER_JOB_FUNCTION':
//       case 'MEMBER_COUNTRY':
//       case 'MEMBER_REGION':
//       case 'MEMBER_COMPANY':
//         earliest = new Date(today.getTime() - 181 * dayTime);
//         break;
//       // Demographic ALL Live: 2 years
//       case 'MEMBER_COMPANY_SIZE_CAMPAIGNS':
//       case 'MEMBER_INDUSTRY_CAMPAIGNS':
//       case 'MEMBER_SENIORITY_CAMPAIGNS':
//       case 'MEMBER_JOB_TITLE_CAMPAIGNS':
//       case 'MEMBER_JOB_FUNCTION_CAMPAIGNS':
//       case 'MEMBER_COUNTRY_CAMPAIGNS':
//       case 'MEMBER_REGION_CAMPAIGNS':
//       case 'MEMBER_COMPANY_CAMPAIGNS':
//         isCampaigns = true;
//         earliest = new Date(today.getTime() - 365 * 2 * dayTime);
//         break;
//     }
//
//     if (earliest) {
//       if (dateRange.start < earliest) {
//         dateRange.start = earliest;
//       }
//       if (dateRange.start > dateRange.end) {
//         return []
//       }
//     }
//
//     const start = new Date(dateRange.start).toISOString().substr(0, 10).split('-');
//     const end = new Date(dateRange.end).toISOString().substr(0, 10).split('-');
//
//     const otherParams: any = {
//       q: 'analytics',
//       pivot: type,
//       timeGranularity: 'DAILY',
//       'dateRange.start.day': start[2],
//       'dateRange.start.month': start[1],
//       'dateRange.start.year': start[0],
//       'dateRange.end.day': end[2],
//       'dateRange.end.month': end[1],
//       'dateRange.end.year': end[0],
//       accounts: [config.account_urn]
//     };
//
//     // build breakdowns by campaigns params
//     let campaign_name, typeCampaigns;
//     if (isCampaigns) {
//       campaign_name = profile.accounts.find(a => a.urn === config.account_urn).campaigns.find(c => c.urn === config.campaign_urn).name;
//       typeCampaigns = type.split('_');
//       typeCampaigns.pop();
//       typeCampaigns = typeCampaigns.join('_');
//
//       // otherParams change
//       otherParams.pivot = typeCampaigns;
//       otherParams.timeGranularity = 'ALL';
//       otherParams.campaigns = [config.campaign_urn];
//
//       typeCampaigns = typeCampaigns.toLowerCase();
//     }
//
//     let res, report, entity, destinationUrl;
//     switch (type) {
//       case 'ACCOUNT':
//       // **impossible** get SHARE name - not enough permissions
//       case 'SHARE':
//       case 'CONVERSION':
//       case 'CARD_INDEX':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', otherParams)).elements;
//
//         return res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           delete datum.dateRange;
//           delete datum.pivotValues;
//           return {
//             date,
//             ...datum
//           };
//         });
//
//       case 'SERVING_LOCATION':
//       case 'MEMBER_COMPANY_SIZE':
//       case 'MEMBER_COMPANY_SIZE_CAMPAIGNS':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', otherParams)).elements;
//
//         report = res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           delete datum.dateRange;
//           delete datum.pivotValues;
//           datum[typeCampaigns || config.type] = type === 'MEMBER_COMPANY_SIZE_CAMPAIGNS' || 'MEMBER_COMPANY_SIZE' ? companySizeMap[datum.pivotValue] : datum.pivotValue;
//           delete datum.pivotValue;
//
//           return {
//             date,
//             ...datum
//           };
//         });
//         break;
//
//       case 'MEMBER_COMPANY':
//       case 'MEMBER_COMPANY_CAMPAIGNS':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(*))))'
//         })).elements;
//
//         report = res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           delete datum.dateRange;
//           delete datum.pivotValues;
//           datum[typeCampaigns || config.type] = datum['pivotValue~'] ? datum['pivotValue~'].localizedName : datum.pivotValue;
//           delete datum['pivotValue~'];
//           delete datum.pivotValue;
//
//           return {
//             date,
//             ...datum
//           };
//         });
//         break;
//
//       case 'COMPANY':
//       // error 'too much data' in MEMBER_JOB_TITLE
//       case 'MEMBER_JOB_TITLE':
//       case 'MEMBER_SENIORITY':
//       case 'MEMBER_INDUSTRY':
//       case 'MEMBER_JOB_FUNCTION':
//       case 'MEMBER_JOB_TITLE_CAMPAIGNS':
//       case 'MEMBER_SENIORITY_CAMPAIGNS':
//       case 'MEMBER_INDUSTRY_CAMPAIGNS':
//       case 'MEMBER_JOB_FUNCTION_CAMPAIGNS':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(name))))'
//         })).elements;
//         report = res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           datum[typeCampaigns || config.type] = datum['pivotValue~'] ? datum['pivotValue~'].name.localized.en_US : null;
//           delete datum.dateRange;
//           delete datum['pivotValue~'];
//           delete datum.pivotValues;
//
//           if (datum['pivotValue!']) { // remove error field when can't find the name with the projection
//             delete datum['pivotValue!'];
//           }
//
//           return {
//             date,
//             ...datum
//           };
//         });
//         break;
//
//       case 'MEMBER_COUNTRY':
//       case 'MEMBER_REGION':
//       case 'MEMBER_COUNTRY_CAMPAIGNS':
//       case 'MEMBER_REGION_CAMPAIGNS':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(name))))'
//         })).elements;
//         report = res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           datum[typeCampaigns || config.type] = datum['pivotValue~'].name.value;
//           delete datum.dateRange;
//           delete datum['pivotValue~'];
//           delete datum.pivotValues;
//
//           return {
//             date,
//             ...datum
//           };
//         });
//         break;
//
//       case 'CAMPAIGN':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(name,status,unitCost,objectiveType,campaignGroup~(name)))))'
//         })).elements;
//
//         return res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           const pivot_name = datum['pivotValue~'].name;
//           const status = datum['pivotValue~'].status;
//           // **test** maybe 'bid' is 'unitCost'
//           const bid = datum['pivotValue~'].unitCost;
//           const objective = datum['pivotValue~'].objectiveType;
//           const campaignGroup_urn = datum['pivotValue~'].campaignGroup;
//           const campaignGroup_name = datum['pivotValue~']['campaignGroup~'].name;
//           delete datum.dateRange;
//           delete datum['pivotValue~'];
//           delete datum.pivotValues;
//
//           return {
//             campaignGroup_urn,
//             campaignGroup_name,
//             date,
//             pivot_name,
//             status,
//             bid,
//             objective,
//             ...datum
//           };
//         });
//
//       case 'CAMPAIGN_GROUP':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(name))))'
//         })).elements;
//
//         return res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           const pivot_name = datum['pivotValue~'] ? datum['pivotValue~'].name : null;
//           delete datum.dateRange;
//           delete datum['pivotValue~'];
//           delete datum.pivotValues;
//
//           if (datum['pivotValue!']) { // remove error field when can't find the name with the projection
//             delete datum['pivotValue!'];
//           }
//
//           return {
//             date,
//             pivot_name,
//             ...datum
//           };
//         });
//
//       // TODO handle text ads, now we have only Sponsored Content creatives. there are other types - we will fix when crash
//       // now possible - **impossible** get CREATIVE name - not enough permissions. use 'pivot_data' instead
//       case 'CREATIVE':
//         res = (await this.request('/v2/adAnalyticsV2', accessToken, 'analytics', {
//           ...otherParams,
//           projection: '(*,elements(*(*,pivotValue~(variables(*,data(*,com.linkedin.ads.SponsoredVideoCreativeVariables(*,userGeneratedContentPost~(*)),com.linkedin.ads.SponsoredUpdateCarouselCreativeVariables(*,share~(*)),com.linkedin.ads.SponsoredUpdateCreativeVariables(*,share~(*)))),status,type,campaign~(name,unitCost,objectiveType,campaignGroup~(name))))))'
//         })).elements;
//
//         // inMail - collect and fetch inMail creatives data - projection unsupported - 'Unsupported URN domain: li:adInMailContent'
//         const ids = res.filter(a => a['pivotValue~'].type === 'SPONSORED_INMAILS')
//           .map(a => a['pivotValue~'].variables.data['com.linkedin.ads.SponsoredInMailCreativeVariables'].content.split(':')[3]);
//         let inMail = null;
//         if (ids.length > 0) {
//           inMail = (await this.request('/v2/adInMailContentsV2', accessToken, 'analytics', {
//             ids
//           })).results;
//         }
//
//         return res.map(datum => {
//           const date = dayString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
//           const status = datum['pivotValue~'].status;
//           const campaign_urn = datum['pivotValue~'].campaign;
//           campaign_name = datum['pivotValue~']['campaign~'].name;
//           const objective = datum['pivotValue~']['campaign~'].objectiveType;
//           // **test** maybe 'bid' is 'unitCost'
//           const bid = datum['pivotValue~']['campaign~'].unitCost;
//           const campaignGroup_urn = datum['pivotValue~']['campaign~'].campaignGroup;
//           const campaignGroup_name = datum['pivotValue~']['campaign~']['campaignGroup~'].name;
//
//           const ad_type = datum['pivotValue~'].type;
//           switch (ad_type) {
//             case 'TEXT_AD':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.TextAdCreativeVariables'];
//               datum.title = entity.title;
//               datum.text = entity.text;
//
//               destinationUrl = datum['pivotValue~'].variables.clickUri;
//               this.utmApdate(datum, destinationUrl);
//
//               break;
//             case 'SPONSORED_STATUS_UPDATE':
//               // const pivot_data = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateCreativeVariables'];
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateCreativeVariables']['share~'];
//               if (entity) {
//                 datum.creative_name = entity.subject;
//                 datum.entity_urn = entity.id;
//                 datum.title = entity.content.title;
//                 datum.text = entity.text.text;
//                 datum.thumbnail = entity.content.contentEntities[0].thumbnails ? entity.content.contentEntities[0].thumbnails[0].resolvedUrl : null;
//
//                 destinationUrl = entity.content.contentEntities[0].entityLocation;
//                 this.utmApdate(datum, destinationUrl);
//               }
//
//               break;
//             // no utm data on inMails
//             case 'SPONSORED_INMAILS':
//               entity = inMail[datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredInMailCreativeVariables'].content.split(':')[3]];
//               datum.entity_urn = entity.id;
//               datum.creative_name = entity.name;
//               datum.title = `${entity.name} - ${entity.subject} (${entity.id})`;
//               break;
//             case 'SPONSORED_VIDEO':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredVideoCreativeVariables']['userGeneratedContentPost~'];
//               if (entity) {
//                 datum.entity_urn = entity.id;
//                 const entityInfo = entity.specificContent['com.linkedin.ugc.ShareContent'];
//                 datum.title = entityInfo.media[0].title ? entityInfo.media[0].title.text : null;
//                 datum.text = entityInfo.shareCommentary.text;
//
//                 const landingPage = entityInfo.media[0].landingPage;
//                 if (landingPage) {
//                   destinationUrl = landingPage.landingPageUrl;
//                   this.utmApdate(datum, destinationUrl);
//                 }
//               }
//
//               break;
//             // Sponsored Carousel Ad: Displays multiple images in succession in a single ad unit, each with its own description and destination link
//             // we report only the first one - contentEntities[0]
//             case 'SPONSORED_UPDATE_CAROUSEL':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateCarouselCreativeVariables']['share~'];
//               datum.entity_urn = entity.id;
//               datum.creative_name = entity.subject;
//               datum.title = entity.content.contentEntities[0].title;
//               datum.text = entity.text.text;
//
//               destinationUrl = entity.content.contentEntities[0].landingPageUrl;
//               this.utmApdate(datum, destinationUrl);
//
//               break;
//             case 'SPOTLIGHT_V2':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SpotlightCreativeVariablesV2'];
//               datum.title = entity.headline;
//               datum.text = entity.description;
//
//               destinationUrl = datum['pivotValue~'].variables.clickUri;
//               this.utmApdate(datum, destinationUrl);
//               break;
//
//             case 'JOBS_V2':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.JobsCreativeVariablesV2'];
//               datum.title = entity.companyName;
//               datum.text = entity.headline['com.linkedin.ads.JobsHeadline'] ? entity.headline['com.linkedin.ads.JobsHeadline'] : entity.headline.string;
//
//               break;
//
//             case 'FOLLOW_COMPANY_V2':
//               entity = datum['pivotValue~'].variables.data['com.linkedin.ads.FollowCompanyCreativeVariablesV2'];
//               datum.title = entity.organizationName;
//               datum.text = `${entity.description['com.linkedin.ads.FollowCompanyDescription'] || entity.description.string}, ${entity.headline['com.linkedin.ads.FollowCompanyHeadline']}`;
//
//               break;
//             default:
//               // 6 types of ads
//               console.log(util.inspect(datum, {showHidden: false, depth: null}));
//               throw new Error('Need to investigate new type of ads');
//           }
//
//           delete datum.dateRange;
//           delete datum['pivotValue~'];
//           delete datum.pivotValues;
//
//           return {
//             date,
//             creative_id: datum.pivotValue.split(':')[3],
//             campaign_urn,
//             campaign_name,
//             objective,
//             campaignGroup_urn,
//             campaignGroup_name,
//             status,
//             type: ad_type,
//             bid,
//             ...datum
//           };
//         });
//       default:
//         throw new Error('Must supply type');
//     }
//
//     if (isCampaigns) {
//       return report.map(datum => ({...datum, campaign_name}))
//     } else {
//       return report;
//     }
//   }
//
//   queries(profile: ProfileObj) {
//     const accounts = profile.accounts || [];
//
//     const configs = accounts.map(a => ({account_urn: a.urn}));
//     const configsCampaigns = accounts.map(a => {
//       if (a.campaigns) {
//         return a.campaigns.map(c => ({account_urn: a.urn, campaign_urn: c.urn}));
//       } else {
//         return [];
//       }
//     }).reduce((a, b) => a.concat(b), []);
//
//     const reports = {};
//     linkedInAdsTypes.forEach(t => reports[t] = configs);
//     linkedInAdsByCampaignTypes.forEach(t => reports[t] = configsCampaigns);
//
//     return reports;
//   }
// }
