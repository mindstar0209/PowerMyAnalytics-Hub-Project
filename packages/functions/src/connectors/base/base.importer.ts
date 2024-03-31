import {ProviderAccountDocument} from './account.document';
import {ConnectorOAuthProvider} from './base.oauth';
import {DataConnector, ReportDataConfig} from './base.connector';
import {AsyncDataResponse, DataResponse} from './data-response/data-response';
import {DateRange} from '../../utils/cache-live-range/cache-live-range';
import {InitialTask, Task} from '../../background/tasker/tasker';
import {currentTotalMemory} from '../../../../shared/utils/inspect/memory';
import * as parser from 'cron-parser';
import {exportsService} from '../../services';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import * as admin from 'firebase-admin';
import {firestore} from 'firebase-admin';
import {ExportError, UnrecoverableError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {functionsURL} from '../../firebase';
import fetch from 'node-fetch';
import {
  OrganizationDocument,
  OrganizationDocumentBilling,
} from '../../../../shared/types/organization/organization.document';
import {UserDocument} from '../../../../shared/types/user';
import {LogsService} from '../../services/logs/logs.service';
import {AdminDocumentReference} from '../../../../shared/types/document-reference';
import {ExportDocument, ExportStatus} from '../../../../shared/types/exports';
import {ReportDocument} from '../../../../shared/types/reports';
import {FilterUtils} from '../../../../shared/utils/filter/filter';
import {fromShortISO, getDateRange, toShortString} from '../../../../shared/utils/date/date';
import * as functions from 'firebase-functions';
import {wait} from '../../../../shared/utils/wait/wait';
import {ReportResponse} from './report/base.report';
import DocumentReference = firestore.DocumentReference;
import {DUMMY_ACCOUNT_ID, getEndpointSuffix} from '../../../../shared/utils/url/url';

export type DataImporterTypes = 'imports';

export interface DataImporterDataConfig extends ReportDataConfig {
  type: DataImporterTypes;
}

export abstract class DataImporter<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>
> extends DataConnector<T, R> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: '',
  };

  dateFields = ['date', 'DATE', 'date_actual', 'TimePeriod', 'Day', 'day'];

  reportTypes: DataImporterTypes[] = ['imports'];

  tasksCollection = 'exports';

  dateRangeSensitive = {imports: 32}; // Create tasks 32 days max at a time
  tasksIncludeQuery = false;
  minTaskDays = 7;

  addDateToReport = true;

  async reportData(account: T, dateRange: DateRange, config: DataImporterDataConfig): Promise<AsyncDataResponse> {
    return new DataResponse([]);
  }

  queries(account: T) {
    return {
      imports: [{}],
    };
  }

  async pollReportDataBucket(asyncId: string, attempts: number, waitTime = 5000) {
    for (let i = 0; i < attempts; i++) {
      try {
        return JSON.parse(await this.getAsyncReportData(asyncId)) as ReportResponse;
      } catch (e) {
        if (e.code === 202) {
          await wait(waitTime);
          console.log(`Waiting for report ${asyncId}... (attempt ${i + 1}/${attempts})`);
        } else {
          throw e;
        }
      }
    }
    throw new Error(`Could not get report data with asyncId ${asyncId} after ${attempts} attempts`);
  }

  async getReportDataAsync(
    url: string,
    urlParams: URLSearchParams,
    body: any,
    accessToken: string
  ): Promise<ReportResponse> {
    console.error('Should never get here, because of bucket implementation');

    urlParams.set('async', 'true');

    const {asyncId, executionId} = (await this.getReportData(url, urlParams, body, accessToken)) as any;
    console.log('Async report', asyncId, executionId);

    // Naive solution!
    // Polling has two disadvantages:
    // 1. It will be limited to the cloud function time (9 minutes)
    // 2. It uses a lot of cpu time
    // Using AsyncDataResponse can be better, but because there are multiple reports,
    // `getReportDataAsync` will need to be implemented for all by default, instead of `getReportData`
    return this.pollReportDataBucket(asyncId, Infinity);
  }

  async getConnectorMetadata(connector: string, accessToken: string) {
    const url = functionsURL + 'http-connectors/connector-metadata';
    console.log('Fetching connector metadata', url, accessToken);

    const res = await fetch(`${url}?connector=${connector}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        authorization: 'Bearer ' + accessToken,
      },
    });

    if (!res.ok) {
      throw new Error(await res.text());
    }

    return await res.json();
  }

  async getReportData(
    url: string,
    urlParams: URLSearchParams,
    body: any,
    accessToken: string
  ): Promise<ReportResponse> {
    console.log('Fetching report', url, urlParams, JSON.stringify(body), accessToken);
    console.log(`${url}?${urlParams}`);

    const res = await fetch(`${url}?${urlParams}`, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        authorization: 'Bearer ' + accessToken,
      },
    });

    if (!res.ok) {
      // If the payload for the report is too large, the request will fail
      if (res.status === 502) {
        console.log('Report too large, retrying with async');
        return this.getReportDataAsync(url, urlParams, body, accessToken);
      }

      const text = await res.text();
      const errorInfo = `${text} (${res.status.toString()})`;
      let error;

      try {
        const json = JSON.parse(text);
        error = json && json.message ? json.message : errorInfo;
      } catch (e) {
        error = errorInfo;
      }

      throw new Error(error);
    }

    let json;
    try {
      json = await res.json();

      // It is possible that an endpoint was not deployed with bucket support
      if (json.bucketPath) {
        const {bucketPath, executionId} = json;
        console.log('Report bucket path', bucketPath, executionId);

        return this.pollReportDataBucket(bucketPath, 20, 1000);
      }
      return json;
    } catch (e) {
      console.error('Error parsing json', e);
      throw e;
    }
  }

  async getReport(report: ReportDocument, accessToken: string) {
    // Simplify filters
    let filtersSimple = {};
    if (report.filters) {
      filtersSimple = FilterUtils.getFiltersSimplified(report.filters);
    }

    // Build request params and body
    const urlParams = new URLSearchParams({
      organizationId: report.organization.id,
      accountId: report.accountId,
      fields: report.fields.join(','),
      options: JSON.stringify({
        orderBy: report.options.orderBy,
        descending: report.options.descending,
        limit: report.options.limit,
      }),
      start: report.dateRange.dateStart,
      end: report.dateRange.dateEnd,
      aggregate: '',
      source: `exports_${this.type}`,
      bucket: '', // Respond with bucket file path
    });

    const body = {
      filters: filtersSimple,
      config: report.config,
    };

    // Make request
    const connector = report.connector === 'facebook_instagram_ads' ? 'facebook_ads' : report.connector;
    const url = functionsURL + getEndpointSuffix('report', connector, report.accountId);

    if (report.accountId === DUMMY_ACCOUNT_ID) {
      body.config.connector = connector;
    }

    return this.getReportData(url, urlParams, body, accessToken);
  }

  abstract exportReports(
    account: T,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}>
  ): Promise<void>;

  async organizationAccessToken(organizationRef: DocumentReference | AdminDocumentReference): Promise<string> {
    const organizationSnap = await organizationRef.get();
    if (!organizationSnap.exists) {
      throw new UnrecoverableError("Reference for organization doesn't exist");
    }
    const organization = organizationSnap.data() as OrganizationDocument;
    const users = Object.keys(organization.users);
    if (users.length === 0) {
      throw new UnrecoverableError('Organization has no users');
    }
    const userSnap = await admin.firestore().collection('users').doc(users[0]).get();
    if (!userSnap.exists) {
      throw new UnrecoverableError("Reference for organization doesn't exist");
    }
    const user = userSnap.data() as UserDocument;

    return user.apiToken;
  }

  async run(task: Task): Promise<Task[]> {
    if (task.subType !== 'imports') {
      console.warn(`DataImporter.run: Unsupported task subType ${task.subType}`);
      return [];
    }
    const getReportErrors: string[] = [];

    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError("Reference for task doesn't exist");
    }

    // Mark the export as running
    await snapshot.ref.update({isRunning: true});

    // Get export
    let exportStatus: ExportStatus = 'active';
    const exportData = snapshot.data() as ExportDocument;
    exportData.id = snapshot.id;
    console.log('Export destination:', exportData.id, exportData.destination);

    // Timeout of the export execution so we will be able to update the status of the export
    const executionTimeout = setTimeout(async () => {
      console.error('Export timeout error');
      await snapshot.ref.update({status: 'error', isRunning: false});
      await LogsService.log(snapshot.ref, 'exports.errorExecution.' + exportData.destination, {
        error: 'Execution timeout',
      });
    }, 9 * 59 * 1000); // ~9 minutes

    try {
      // Exports require an Enterprise plan
      if (this.tasksCollection === 'exports') {
        const organizationSnapshot = await exportData.organization.get();
        if (organizationSnapshot.exists) {
          const billing = organizationSnapshot.get('billing') as OrganizationDocumentBilling;
          if (billing.planCode.indexOf('ENT') === -1) {
            throw new ExportError(['Exports require an Enterprise plan']);
          }
        }
      }

      if (!exportData.destinationAccount) {
        throw new ExportError(['Destination account is not defined for export']);
      }

      const accessToken = await this.organizationAccessToken(exportData.organization);

      // Get reports to export
      let reports: AdminDocumentReference[] = [];
      if (exportData.reportOrGroup === 'report') {
        reports.push(exportData.report);
      } else if (exportData.reportOrGroup === 'group') {
        reports = await exportsService.getReportGroup(exportData.report.id);
      }

      const reportsData: Dictionary<{report: any; request: Promise<ReportResponse>}> = {};
      await Promise.all(
        reports.map(async r => {
          // Get report
          const reportSnapshot = await r.get();
          if (!reportSnapshot.exists) {
            throw new ExportError(['Trying to export a non-existing report']);
          }
          const report = reportSnapshot.data() as ReportDocument;

          // Update report date range
          if (report.dateRange.dateRangeName !== 'Custom') {
            const startCustom = fromShortISO(report.dateRange.dateStart);
            // TODO: Convert custom start date (in timezone of report creator) to local time
            const {start, end} = getDateRange(
              report.dateRange.dateRangeName,
              startCustom,
              report.dateRange.isIncludeToday
            );
            report.dateRange.dateStart = toShortString(start);
            report.dateRange.dateEnd = toShortString(end);
            // TODO: Convert locally-generated date range into timezone of report creator

            await reportSnapshot.ref.update({dateRange: report.dateRange});
            console.log('Report date range updated:', r.id, report.dateRange.dateRangeName, report.dateRange);
          }

          // Enforce date field export
          if (this.addDateToReport) {
            try {
              if (!report.fields.filter((field: string) => this.dateFields.includes(field)).length) {
                const dateColumn = (await this.getConnectorMetadata(report.connector, accessToken)).dateColumn;
                if (!report.fields.includes(dateColumn)) {
                  console.log(`Adding dateColumn ${dateColumn} to report ${report.name}`);
                  report.fields.push(dateColumn);
                }
              }
            } catch (e) {
              throw new ExportError([`Unable to get connectors list ${e.message}`]);
            }
          }

          // Add report/request
          return this.getReport(report, accessToken)
            .then(response => {
              const request = Promise.resolve(response);
              reportsData[r.id] = {report, request};
            })
            .catch((e: any) => {
              getReportErrors.push(`Exporting report '${report.name}', ${e.message}`);
            });
        })
      );

      let account: T;
      try {
        // Get destination account
        const accountSnapshot: any = await exportData.destinationAccount.get();
        if (!accountSnapshot.exists) {
          throw new ExportError(['Export destination account does not exist']);
        }
        account = await this.provider.getAccount(accountSnapshot); // Refresh token if needed
        console.log('Export account:', account.id, account.name);
      } catch (e) {
        throw new ExportError([`Unable to get account ${e.message}`]);
      }

      // Export reports
      await this.exportReports(account, exportData, reportsData);
      if (getReportErrors.length === 0) {
        await LogsService.log(snapshot.ref, 'exports.successExecution', {});
      }
    } catch (e) {
      if (!(e instanceof ExportError)) {
        e.messages = [e.message];
      }
      getReportErrors.push(...e.messages);
    } finally {
      if (getReportErrors.length > 0) {
        // Log export errors
        exportStatus = 'error';
        console.log('Export errors:', getReportErrors);
        await Promise.all(
          getReportErrors.map(async (error: any) => {
            return LogsService.log(snapshot.ref, 'exports.errorExecution.' + exportData.destination, {error});
          })
        );
      }
      clearTimeout(executionTimeout);
    }

    // Update export status
    await snapshot.ref.update({status: exportStatus, isRunning: false});

    return [];
  }

  async getTasks(timeOffset: number | null, organizations: Set<string>): Promise<InitialTask[]> {
    const now = new Date();
    now.setMinutes(0);

    // This should handle special timezone such as 'Asia/Calcutta' which is 5:30 hours ahead of UTC #4427
    const nowPlus = new Date();
    nowPlus.setMinutes(30);

    const almostNow = new Date();
    almostNow.setMinutes(-1); // Last hour at 59 minutes

    let exports = (await exportsService.listByDestination(this.type)) as ExportDocument[];
    console.log('Got all exports', currentTotalMemory(), exports.length);

    // Filter exports that are paused or already running
    exports = exports.filter(e => e.status !== 'paused' && (e.isRunning === undefined || !e.isRunning));

    // Filter exports to active organizations
    exports = exports.filter(e => organizations.has(e.organization.id));

    // Filter exports by cron format
    exports = exports.filter(e => {
      const next = parser.parseExpression(e.schedule, {currentDate: almostNow, tz: e.timezone}).next();
      const nextDate = new Date((next as any)._date.ts);
      return (
        Math.abs(nextDate.getTime() - now.getTime()) < 60 * 1000 ||
        Math.abs(nextDate.getTime() - nowPlus.getTime()) < 60 * 1000
      );
    });

    return exports.map(e => ({
      refId: e.id,
      collection: 'exports',
      type: this.type,
      priority: true,
      subType: 'imports',
      query: {},
      dates: {start: now, end: now, exclusive: false},
    }));
  }

  exports(runTimeOpts: functions.RuntimeOptions): {[key: string]: any} {
    return {
      config: this.exportConfig(runTimeOpts),
    };
  }
}
