// import {Google} from './google';
// import {DateRange} from '../../helpers/cache-live-range/cache-live-range';
// import {gaEvent} from '../../helpers/ga/ga';
// import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
// import {ProfileObj} from '../../services/oAuthConnector';
// import {UnrecoverableError} from '../../helpers/errors';
// import {Parser as JSONParser} from 'json2csv';
// import {AsyncDataResponse} from '../../helpers/async';
// import {sumObjectsMetrics} from '../../helpers/sub-objects/sum-objects';
// import * as functions from 'firebase-functions';
// import {functionsConfig} from '../../config';
// import {queryString} from '../../helpers/query-string';
// import {shallowEquals} from '../../helpers/equals-object';
//
// const METRICS = ['adCost', 'adClicks', 'impressions'];
//
// export class GoogleAnalytics extends Google {
//   title = 'Google Analytics';
//   configMainKey = 'account_id';
//
//   noOverride = new Set(['imports']); // Don't delete jobs from the database
//   dateSensitive = 30; // Create tasks 30 days max at a time
//   includeQuery = false;
//
//   apiURL: string = 'https://www.googleapis.com/analytics/v3/';
//   apiURLUploads: string = this.apiURL.replace('analytics', 'upload/analytics');
//
//   constructor(ref, zoho: ZohoSubscriptionManager) {
//     super(ref, zoho, 'analytics');
//   }
//
//   async accounts(req, res) {
//     let accounts: any[];
//     try {
//       accounts = await this.getServiceToken(req, res, {saturate: true});
//     } catch (e) {
//       res.json([]);
//       return Promise.resolve();
//     }
//     await gaEvent(req.userKey, {category: this.serviceName, action: `User is asking for GA accounts`});
//
//     const structure = (await Promise.all(accounts.map(async ([accountId, profile, token]) => {
//       const gaAccounts = (await this.request('management/accountSummaries', token.token.access_token)).items
//         .map(a => ({
//           id: a.id,
//           name: a.name,
//           properties: a.webProperties ? a.webProperties.map(p => ({id: p.id, name: p.name})) : []
//         }));
//
//       await this.accountRef(req.userKey, accountId).child('gaAccounts')
//         .set(gaAccounts.map(({id, name}) => ({id, name})));
//
//       await Promise.all(gaAccounts.map(async acc => Promise.all(acc.properties.map(async wp => {
//         const profilesArr = (await this.request('management/accounts/' + acc.id + '/webproperties/' + wp.id + '/profiles', token.token.access_token)).items;
//         const profiles = {};
//         profilesArr.forEach(p => profiles[p.id] = ({id: p.id, name: p.name}));
//
//         try {
//           const sources = (await this.request('management/accounts/' + acc.id + '/webproperties/' + wp.id + '/customDataSources', token.token.access_token)).items;
//           wp.dataSources = sources.map(i => ({
//             id: i.id,
//             name: i.name,
//             profiles: i.profilesLinked ? i.profilesLinked.map(id => profiles[id]) : []
//           }));
//         } catch (e) {
//           console.warn(e);
//           wp.dataSources = [];
//         }
//       }))));
//
//       return gaAccounts;
//     }))).reduce((a, b) => a.concat(b), []);
//
//     res.json(structure);
//   }
//
//   async uploadData(importId: string, config: any, dateRange: DateRange, data, token) {
//     const json2csvParser = new JSONParser({fields: Object.keys(data[0])});
//     const csv = json2csvParser.parse(data);
//     const utf8 = Buffer.from(csv).toString('utf8');
//     const base64Data = Buffer.from(utf8).toString('base64');
//
//     const contentType = 'application/octet-stream';
//     const metadata = {
//       title: `PowerMyAnalytics - ${config.serviceId} - ${dateRange.start.toISOString().substr(0, 10)} - ${dateRange.end.toISOString().substr(0, 10)}.csv`,
//       mimeType: contentType
//     };
//
//     const lineBreak = '\r\n';
//     const boundary = '-------314159265358979323846';
//     const delimiter = `${lineBreak}--${boundary}${lineBreak}`;
//
//     const multipartRequestBody =
//       delimiter +
//       `Content-Type: application/json${lineBreak}${lineBreak}` +
//       JSON.stringify(metadata) +
//       delimiter +
//       `Content-Disposition: form-data; name="${metadata.title}"; filename="${metadata.title}"${lineBreak}` +
//       `Content-Type: ${contentType}${lineBreak}` +
//       `Content-Transfer-Encoding: base64${lineBreak}` +
//       lineBreak + base64Data + `${lineBreak}--${boundary}--`;
//
//     const url = `${this.apiURLUploads}management/accounts/${config.ga.accountId}/webproperties/${config.ga.propertyId}/customDataSources/${config.ga.dataSourceId}/uploads?uploadType=multipart`;
//     console.log('Uploading', url);
//
//     const req = await fetch(url, {
//       method: 'POST',
//       headers: {
//         'authorization': 'Bearer ' + token.token.access_token,
//         'Content-Type': `multipart/mixed; boundary="${boundary}"`
//       },
//       body: multipartRequestBody
//     });
//
//     const res = await req.text();
//
//     const json = JSON.parse(res);
//     console.info('Upload response', json);
//
//     if ('error' in json) {
//       throw new Error(json.error.message);
//     }
//
//     return json;
//   }
//
//   async getViewData(importId: string, viewId: string, dateRange: DateRange, token, dimensions, metrics, filters = []) {
//     filters.push(functionsConfig.analytics.importIdField + '==' + importId);
//     const query = {
//       ids: 'ga:' + viewId,
//       'start-date': dateRange.start.toISOString().substr(0, 10),
//       'end-date': dateRange.end.toISOString().substr(0, 10),
//       metrics: metrics.map(f => 'ga:' + f).join(','),
//       dimensions: dimensions.map(f => 'ga:' + f).join(','),
//       filters: filters.join(';'),
//     };
//     const result = await this.request('data/ga?' + queryString(query), token.token.access_token);
//
//     if (!result.rows) {
//       return [];
//     }
//
//     const objs = [];
//     result.rows.forEach(row => {
//       const obj = {};
//       result.columnHeaders.forEach(({name, columnType}, i) => {
//         let v = row[i];
//         if (columnType === 'METRIC') {
//           v = Number(v);
//         }
//         obj[name] = v;
//       });
//       objs.push(obj);
//     });
//
//     return objs;
//   }
//
//   rows2dict(rows, dimensions) {
//     const dict = {};
//     rows.forEach(row => dict[dimensions.map(d => row['ga:' + d]).join(',')] = row)
//     return dict;
//   }
//
//   async liveData(userKey: string, accountId: string, dateRange: DateRange, config: { importId: string, import: any }): Promise<any> {
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//
//     const importConfig = config.import;
//
//     const relevantConnector = this.allConnectors.find(c => c.serviceName === importConfig.serviceId);
//     if (!relevantConnector) {
//       throw new UnrecoverableError('Couldn\'t find connector with ID ' + importConfig.serviceId);
//     }
//
//     console.log("Relevant Connector", relevantConnector.serviceName);
//
//     const user = (await this.userRef(userKey).once('value')).val();
//     const accounts = await relevantConnector.getAccountsWithTokens(userKey);
//
//     const gaFieldNames = Object.keys(relevantConnector.googleAnalyticsConfig);
//     const mainDimensions = ['date', 'source', 'medium'];
//     const gaViewSummaryData = await this.getViewData(config.importId, importConfig.ga.profileId, dateRange, token, mainDimensions, METRICS);
//     const gaSummaryDict = this.rows2dict(gaViewSummaryData, mainDimensions);
//
//
//     const gaFields = new Set(gaFieldNames.map(f => relevantConnector.googleAnalyticsConfig[f]).reduce((a, b) => a.concat(b), []));
//     console.info('Fields', gaFields);
//     const schema = (await relevantConnector.schema()).filter(s => gaFields.has(s.name));
//     let data = await relevantConnector.getReportData(userKey, user, accounts, importConfig.serviceConfig, dateRange, schema);
//     data = data.filter(d => Object.keys(d).length > 0);
//
//     if (data.length === 0) {
//       return [];
//     }
//
//     // Create data in desired format
//     const gaData = data.map(datum => {
//       const newDatum = {};
//       Object.keys(relevantConnector.googleAnalyticsConfig).forEach(f => {
//         const repF = relevantConnector.googleAnalyticsConfig[f].map(d => datum[d]).filter(Boolean);
//         newDatum['ga:' + f] = repF.length > 0 ? repF[0] : (METRICS.indexOf(f) > -1 ? '0' : '');
//       });
//
//       try {
//         newDatum['ga:date'] = new Date(newDatum['ga:date']).toISOString().substr(0, 10).replace(/-/g, '');
//       } catch (e) {
//         console.error('errored', newDatum['ga:date'], datum);
//         throw e;
//       }
//
//       if (!newDatum['ga:source']) {
//         newDatum['ga:source'] = importConfig.defaultValues.source;
//       }
//       if (!newDatum['ga:medium']) {
//         newDatum['ga:medium'] = importConfig.defaultValues.medium;
//       }
//
//       newDatum[functionsConfig.analytics.importIdField] = config.importId;
//       newDatum['ga:importBehavior'] = 'OVERWRITE';
//
//       Object.keys(newDatum).forEach(k => newDatum[k] = newDatum[k] || '(not provided)');
//
//       return newDatum;
//     });
//
//     // Reduce and group data to compare with view summary
//     const reducedGroupedData = [];
//     const gaNames = mainDimensions.concat(METRICS).concat(['importBehavior']).map(f => 'ga:' + f);
//     gaData.forEach(row => {
//       const obj = {};
//       gaNames.forEach(f => obj[f] = row[f]);
//       reducedGroupedData.push(obj);
//     });
//     const groupedReducedData = this.rows2dict(sumObjectsMetrics(reducedGroupedData, METRICS.map(m => 'ga:' + m)), mainDimensions);
//
//     const uploadData = [];
//     // Check data to delete
//     const zeroMetrics = {};
//     METRICS.forEach(m => zeroMetrics['ga:' + m] = 0);
//     await Promise.all(Object.keys(gaSummaryDict).map(async k => {
//       const v = gaSummaryDict[k];
//       if (!(k in groupedReducedData) || !shallowEquals(groupedReducedData[k], v)) {
//         const dimensions = gaFieldNames.filter(f => mainDimensions.indexOf(f) === -1 && METRICS.indexOf(f) === -1);
//         const filter = mainDimensions.map(d => 'ga:' + d).map(d => d + '==' + v[d]);
//         const viewData = await this.getViewData(config.importId, importConfig.ga.profileId, dateRange, token, dimensions, METRICS, filter);
//         viewData.forEach(row => {
//           uploadData.push({...v, ...row, ...zeroMetrics});
//         });
//       }
//     }));
//
//     const groupedData = sumObjectsMetrics(uploadData.concat(gaData), METRICS.map(m => 'ga:' + m));
//     const uploadRes = await this.uploadData(config.importId, importConfig, dateRange, groupedData, token);
//
//     return new AsyncDataResponse(uploadRes.id);
//   }
//
//   async asyncReportStatus(userKey: string, accountId: string, config: { importId: string, import: any }, reportInfo: string) {
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//     const gaConfig = config.import.ga;
//
//     const statusRes = await this.request(`management/accounts/${gaConfig.accountId}/webproperties/${gaConfig.propertyId}/customDataSources/${gaConfig.dataSourceId}/uploads/${reportInfo}`, token.token.access_token);
//     console.info('Polling status', statusRes);
//     if (statusRes.status === 'FAILED') {
//       throw new Error(statusRes.errors.join(' AND '));
//     }
//     return statusRes.status === 'COMPLETED' ? reportInfo : false;
//   }
//
//   async asyncReportData(userKey: string, accountId: string, config: { importId: string, import: any, type: string }, reportInfo: string, dateRange: DateRange) {
//     console.debug('asyncReportData', reportInfo);
//     const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
//
//     // Update import run
//     await this.userRef(userKey).child('imports').child(config.importId).update({lastImport: new Date()});
//
//     // Remove previous reports
//     // try {
//     //   const tableName = `${this.serviceName}_${config.type}`;
//     //   const otherReports = await db.query(`SELECT reportId FROM ${tableName} WHERE importId = '${config.importId}' AND status = 'LIVE' AND reportDate = '${reportDate}'`);
//     //   if (otherReports.length > 0) {
//     //     const customDataImportUids = otherReports.map(report => report.reportId);
//     //     console.log('Removing reports', customDataImportUids);
//     //
//     //     // Remove from GA
//     //     const gaConfig = config.import.ga;
//     //     await this.request(`accounts/${gaConfig.accountId}/webproperties/${gaConfig.propertyId}/customDataSources/${gaConfig.dataSourceId}/deleteUploadData`, token.token.access_token, {customDataImportUids}, 'POST');
//     //
//     //     // Remove from MySQL
//     //     await db.query(`UPDATE ${tableName} SET status = 'REMOVED' WHERE reportId IN ('${customDataImportUids.join(`','`)}')`);
//     //   }
//     // } catch (e) {
//     //   if (e.code !== 'ER_NO_SUCH_TABLE') {
//     //     throw e;
//     //   }
//     // }
//
//
//     return [{
//       date: new Date(),
//       userKey,
//       accountId,
//       date_start: dateRange.start.toISOString().substr(0, 10),
//       date_end: dateRange.end.toISOString().substr(0, 10),
//       importId: config.importId,
//       reportId: reportInfo,
//       status: 'LIVE'
//     }];
//   }
//
//   async createImportTasks(overrideOffset = false, days = null) {
//     const timeOffset = new Date().getHours() * 60;
//
//     console.log('createImportTasks', {overrideOffset, timeOffset});
//
//     const snapshot = await this.ref.child('users').once('value');
//     if (!snapshot.exists()) {
//       console.error('No users found');
//       return Promise.resolve();
//     }
//     const usersObj = snapshot.val();
//
//
//     const tasks = {}; // Make tasks unique
//
//     Object.keys(usersObj).forEach((userKey): void => {
//       // if (userKey !== 'Ie8iW8YWyoV1YLOdCWC1hMTzy6o1') {
//       //   return;
//       // }
//
//       const user = usersObj[userKey];
//
//       // If no Zoho account, no accounts, or no imports, or not live
//       if (user.zoho && user.accounts && user.accounts.google && user.imports && this.zoho.isStatusActive(user.zoho.data.status)) {
//         Object.keys(user.imports).forEach(importId => {
//           const import_ = user.imports[importId];
//           const import_offset = import_.timeOffset < 0 ? import_.timeOffset + 24 * 60 : import_.timeOffset;
//           if (import_offset === timeOffset || overrideOffset) {
//             console.log('Import in timeoffset', import_);
//
//             const relevantAccountId = Object.keys(user.accounts.google).find(k => user.accounts.google[k].gaAccounts.find(a => a.id === import_.ga.accountId));
//             if (relevantAccountId) {
//               tasks[this.privateTasker.taskName([this.serviceName, import_.serviceId, importId])] = {
//                 userKey,
//                 accountId: relevantAccountId,
//                 type: this.serviceName,
//                 subType: 'imports',
//                 query: {
//                   importId,
//                   import: import_
//                 }
//               };
//             } else {
//               console.log('No relevant account found');
//             }
//           } else {
//             console.log('Import not in timeoffset', import_offset, timeOffset);
//           }
//         });
//       }
//     });
//
//     return this.privateTasker.createTasks(tasks, days || this.privateTasker.taskDaysByDate());
//   }
//
//   async newImport(snapshot, context) {
//     const import_ = snapshot.val();
//
//     const user = (await this.ref.child('users').child(context.params.userKey).once('value')).val();
//
//     if (!user.accounts.google) {
//       return null;
//     }
//
//     const relevantAccountId = Object.keys(user.accounts.google).find(k => user.accounts.google[k].gaAccounts.find(a => a.id === import_.ga.accountId));
//     if (!relevantAccountId) {
//       console.error('No relevant account found');
//       return null;
//     }
//
//     const tasks = {
//       [this.privateTasker.taskName([this.serviceName, import_.serviceId, context.params.importId])]: {
//         userKey: context.params.userKey,
//         accountId: relevantAccountId,
//         type: this.serviceName,
//         subType: 'imports',
//         query: {
//           importId: context.params.importId,
//           import: import_
//         }
//       }
//     };
//
//     return this.privateTasker.createTasks(tasks, 60);
//   }
//
//
//   queries(profile: ProfileObj) {
//     // Queries run every day. Keep empty
//     return {};
//   }
//
//   exports() {
//     const opts: functions.RuntimeOptions = {
//       timeoutSeconds: 540,
//       memory: '1GB'
//     };
//
//     return {
//       accounts: functions.https.onRequest(this.accounts.bind(this)),
//       cronCreateImports: functions.runWith(opts).pubsub.schedule('0 * * * *').timeZone('Europe/London').onRun(() => this.createImportTasks()),
//
//       newImport: functions.database.ref('users/{userKey}/imports/{importId}/').onCreate(this.newImport.bind(this))
//     }
//   }
// }
