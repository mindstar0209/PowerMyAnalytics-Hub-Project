// import {Provider} from '../base.provider';
// import {ConnectorReport} from './report/connector.report';
// import {ProviderAccountDocument} from '../account.document';
// import {Metadata} from '../metadata/metadata';
// import {ConnectorConfig} from './config/connector.config';
// import * as functions from 'firebase-functions';
// import express from 'express';
// import cors from 'cors';
// import compression from 'compression';
// import * as core from 'express-serve-static-core';
// import {ConnectorSchema} from './schema/connector.schema';
// import {body, query} from 'express-validator';
// import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
// import {Schema, SchemaItem} from '@pma/shared/types/connector';
// import {ConnectorReporter} from './reporter/connector.reporter';
// import {errorMiddleware} from '@pma-functions/http/src/error.middleware';
// import {optionalMiddleware} from '@pma-functions/http/src/optional.middleware';
// import {accountMiddleware} from '@pma-functions/http/src/account.middleware';
// import {anyAuthMiddleware, jwtAuthMiddleware} from '@pma-functions/http/src/auth.middleware';
// import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
// import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';
// import * as httpErrors from 'http-errors';
// import {DocumentReference, FirebaseFirestore} from '@firebase/firestore-types';
// import {FirebaseAuth} from '@firebase/auth-types';
// import {FirebaseDatabase} from '@firebase/database-types';
// import {ReportFilters} from '../connector/reporter/connector.reporter';
// import {ReportDocument} from '@pma/shared/lib/types/reports';
// import {functionsURL} from '@pma-functions/core/src/constants';
// import fetch from 'node-fetch';
// import {OrganizationDocument} from '@pma/shared/lib/types/organization';
// import {UserDocument} from '@pma/shared/types/user';
// import {FilterUtils} from '@pma/shared/utils/filter/filter';
// import {UnrecoverableError} from '@pma-functions/shared/src/errors';
// import {currentTotalMemory} from '@pma/shared/utils/inspect/memory';
//
// // TODO: create a base class for Destination / Source called "ProviderConnector"
// // TODO: then, change class Connector to Source
// export abstract class Destination<T extends ProviderAccountDocument = ProviderAccountDocument> {
//   abstract readonly type: string;
//
//   abstract readonly provider: Provider<T>;
//   metadata!: Metadata;
//
//   abstract readonly config: ConnectorConfig<T>;
//
//   readonly report: ConnectorReport<T>;
//
//   // These parameters are only used for the exported cloud functions
//   constructor(
//     protected database: FirebaseDatabase,
//     protected firestore: FirebaseFirestore,
//     protected auth: FirebaseAuth
//   ) {}
//
//   protected init() {
//     // TODO move to the provider?
//     // Set metadata to be the provider metadata if not set
//     if (!this.metadata) {
//       this.metadata = this.provider.metadata;
//     }
//
//     // Set color to be the provider color if not explicitly specified
//     if (!this.metadata.color) {
//       this.metadata.color = this.provider.metadata.color;
//     }
//   }
//
//   async getAccount(res: express.Response): Promise<T> {
//     return this.provider.auth.getAccount(res.locals.accountSnapshot);
//   }
//
//   /** Config **/
//   async configRequest(req: express.Request, res: express.Response) {
//     const account = await this.getAccount(res);
//
//     // Start with the base config, shared between all reports
//     const config = await this.config.get(account);
//
//     res.json(config);
//   }
//
//   exportConfigEndpoint(app: core.Express): void {
//     app.get(
//       '/config',
//       [
//         anyAuthMiddleware(this.firestore, this.auth),
//         organizationMiddleware,
//         pageViewMiddleware(this.type, 'config', 'Config ' + this.metadata.title),
//         accountMiddleware(this.firestore),
//       ],
//       this.configRequest.bind(this)
//     );
//   }
//
//   async getReport(report: ReportDocument, accessToken: string) {
//     // Simplify filters
//     let filtersSimple = {};
//     if (report.filters) {
//       filtersSimple = FilterUtils.getFiltersSimplified(report.filters);
//     }
//
//     // Build request params and body
//     const urlParams = new URLSearchParams({
//       organizationId: report.organization.id,
//       accountId: report.accountId,
//       fields: report.fields.join(','),
//       options: JSON.stringify({
//         orderBy: report.options.orderBy,
//         descending: report.options.descending,
//         limit: report.options.limit,
//       }),
//       start: report.dateRange.dateStart,
//       end: report.dateRange.dateEnd,
//       aggregate: '',
//       source: `exports_${this.type}`,
//     });
//
//     const body = {
//       filters: filtersSimple,
//       config: report.config,
//     };
//
//     // Make request
//     const connector = report.connector === 'facebook_instagram_ads' ? 'facebook_ads' : report.connector;
//     const url = functionsURL + 'connectors-' + connector.replace('_', '-') + '-report?' + urlParams;
//
//     return fetch(url, {
//       method: 'POST',
//       body: JSON.stringify(body),
//       headers: {
//         'Content-Type': 'application/json',
//         authorization: 'Bearer ' + accessToken,
//       },
//     }).then(async res => {
//       if (!res.ok) {
//         const text = await res.text();
//         const errorInfo = `${text} (${res.status.toString()})`;
//         let error;
//
//         try {
//           const json = JSON.parse(text);
//           error = json && json.message ? json.message : errorInfo;
//         } catch (e) {
//           error = errorInfo;
//         }
//
//         throw new Error(error);
//       }
//
//       return res;
//     });
//   }
//
//   async organizationAccessToken(organizationRef: DocumentReference): Promise<string> {
//     const organizationSnap = await organizationRef.get();
//     if (!organizationSnap.exists) {
//       throw new UnrecoverableError("Reference for organization doesn't exist");
//     }
//     const organization = organizationSnap.data() as OrganizationDocument;
//     const users = Object.keys(organization.users);
//     if (users.length === 0) {
//       throw new UnrecoverableError('Organization has no users');
//     }
//     const userSnap = await this.firestore.collection('users').doc(users[0]).get();
//     if (!userSnap.exists) {
//       throw new UnrecoverableError("Reference for organization doesn't exist");
//     }
//     const user = userSnap.data() as UserDocument;
//
//     return user.apiToken;
//   }
//
//   exportIndexEndpoint(app: core.Express): void {
//     app.get('/', (req, res) => {
//       res.json({
//         type: this.type,
//         metadata: {
//           title: this.metadata.title,
//           color: this.metadata.color,
//           logo: this.metadata.logo,
//         },
//         endpoints: ['/config'],
//       });
//     });
//   }
//
//   exportEndpoints(app: core.Express): void {
//     this.exportIndexEndpoint(app);
//     this.exportConfigEndpoint(app);
//   }
//
//   exports(): functions.HttpsFunction {
//     const app = express();
//     app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
//     this.exportEndpoints(app);
//     app.use(errorMiddleware);
//
//     return functions.https.onRequest(app as any);
//   }
// }
//
// class Remove {
//   dateRangeSensitive = {imports: 32}; // Create tasks 32 days max at a time
//   minTaskDays = 7;
//
//   abstract exportReports(
//     account: T,
//     exportData: any,
//     reportsData: Dictionary<{report: any; request: Promise<Response>}>
//   ): Promise<void>;
//
//   async run(task: Task): Promise<Task[]> {
//     const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
//     if (!snapshot.exists) {
//       throw new UnrecoverableError("Reference for task doesn't exist");
//     }
//
//     // Mark the export as running
//     await snapshot.ref.update({isRunning: true});
//
//     // Get export
//     let exportStatus: ExportStatus = 'active';
//     const exportData = snapshot.data() as ExportDocument;
//     exportData.id = snapshot.id;
//     console.log('Export destination:', exportData.id, exportData.destination);
//
//     try {
//       // Exports require an Enterprise plan
//       const organizationSnapshot = await exportData.organization.get();
//       if (organizationSnapshot.exists) {
//         const billing = organizationSnapshot.get('billing') as OrganizationDocumentBilling;
//         if (billing.planCode.indexOf('ENT') === -1) {
//           throw new ExportError(['Exports require an Enterprise plan']);
//         }
//       }
//
//       if (!exportData.destinationAccount) {
//         throw new ExportError(['Destination account is not defined for export']);
//       }
//
//       // Get destination account
//       const accountSnapshot = await exportData.destinationAccount.get();
//       if (!accountSnapshot.exists) {
//         throw new ExportError(['Export destination account does not exist']);
//       }
//
//       const account = await this.provider.getAccount(accountSnapshot as any);
//       const accessToken = await this.organizationAccessToken(exportData.organization as any);
//       console.log('Export account:', account.id, account.name);
//
//       // Get reports to export
//       let reports: AdminDocumentReference[] = [];
//       if (exportData.reportOrGroup === 'report') {
//         reports.push(exportData.report);
//       } else if (exportData.reportOrGroup === 'group') {
//         reports = await exportsService.getReportGroup(exportData.report.id);
//       }
//
//       const reportsData: Dictionary<{report: any; request: Promise<Response>}> = {};
//       await Promise.all(
//         reports.map(async r => {
//           // Get report
//           const reportSnapshot = await r.get();
//           if (!reportSnapshot.exists) {
//             throw new ExportError(['Trying to export a non-existing report']);
//           }
//           const report = reportSnapshot.data() as ReportDocument;
//
//           // Update report date range
//           if (report.dateRange.dateRangeName !== 'Custom') {
//             const startCustom = fromShortISO(report.dateRange.dateStart);
//             // TODO: Convert custom start date (in timezone of report creator) to local time
//             const {start, end} = getDateRange(
//               report.dateRange.dateRangeName,
//               startCustom,
//               report.dateRange.isIncludeToday
//             );
//             report.dateRange.dateStart = toShortString(start);
//             report.dateRange.dateEnd = toShortString(end);
//             // TODO: Convert locally-generated date range into timezone of report creator
//
//             await reportSnapshot.ref.update({dateRange: report.dateRange});
//             console.log('Report date range updated:', r.id, report.dateRange.dateRangeName, report.dateRange);
//           }
//
//           // Add report/request
//           const request = this.getReport(report, accessToken) as any;
//           reportsData[r.id] = {report, request};
//         })
//       );
//
//       // Export reports
//       await this.exportReports(account, exportData, reportsData);
//       await LogsService.log(snapshot.ref, 'exports.successExecution', {});
//     } catch (e) {
//       if (e instanceof ExportError) {
//         // Log export errors
//         exportStatus = 'error';
//         console.log('Export errors:', e.messages);
//         await Promise.all(
//           e.messages.map(async error => {
//             return LogsService.log(snapshot.ref, 'exports.errorExecution.' + exportData.destination, {error});
//           })
//         );
//       } else {
//         console.log(e);
//         throw e;
//       }
//     }
//
//     // Update export status
//     await snapshot.ref.update({status: exportStatus, isRunning: false});
//
//     return [];
//   }
//
//   async getTasks(timeOffset: number | null, organizations: Set<string>): Promise<InitialTask[]> {
//     const now = new Date();
//     now.setMinutes(0);
//
//     const almostNow = new Date();
//     almostNow.setMinutes(-1); // Last hour at 59 minutes
//
//     let exports = (await exportsService.listByDestination(this.type)) as ExportDocument[];
//     console.log('Got all exports', currentTotalMemory(), exports.length);
//
//     // Filter exports that are paused or already running
//     exports = exports.filter(e => e.status !== 'paused' && (e.isRunning === undefined || !e.isRunning));
//
//     // Filter exports to active organizations
//     exports = exports.filter(e => organizations.has(e.organization.id));
//
//     // Filter exports by cron format
//     exports = exports.filter(e => {
//       const next = parser.parseExpression(e.schedule, {currentDate: almostNow, tz: e.timezone}).next();
//       const nextDate = new Date((next as any)._date.ts);
//       return Math.abs(nextDate.getTime() - now.getTime()) < 60 * 1000;
//     });
//
//     return exports.map(e => ({
//       refId: e.id,
//       collection: 'exports',
//       type: this.type,
//       priority: true,
//       subType: 'imports',
//       query: {},
//       dates: {start: now, end: now, exclusive: false},
//     }));
//   }
// }
