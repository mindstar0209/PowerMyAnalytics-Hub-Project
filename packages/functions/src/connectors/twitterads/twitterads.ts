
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
