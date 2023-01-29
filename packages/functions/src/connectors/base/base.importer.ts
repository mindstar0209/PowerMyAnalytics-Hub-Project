import {ProviderAccountDocument} from './account.document';
import {ConnectorOAuthProvider} from './base.oauth';
import {DataConnector, ReportDataConfig} from './base.connector';
import {AsyncDataResponse, DataResponse} from './data-response/data-response';
import {DateRange} from '../../utils/cache-live-range/cache-live-range';
import {InitialTask, Task} from '../../background/tasker/tasker';
import {currentTotalMemory} from '../../../../shared/utils/inspect/memory';
import * as parser from 'cron-parser';
import {exportsService} from '../../services';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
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
import DocumentReference = firestore.DocumentReference;
import {LogsService} from '../../services/logs/logs.service';
import {AdminDocumentReference} from '../../../../shared/types/document-reference';
import {ExportDocument, ExportStatus} from '../../../../shared/types/exports';
import {ReportDocument} from '../../../../shared/types/reports';
import {FilterUtils} from '../../../../shared/utils/filter/filter';
import {fromShortISO, getDateRange, toShortString} from '../../../../shared/utils/date/date';
import * as functions from 'firebase-functions';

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

  reportTypes: DataImporterTypes[] = ['imports'];

  tasksCollection = 'exports';

  dateRangeSensitive = {imports: 32}; // Create tasks 32 days max at a time
  tasksIncludeQuery = false;
  minTaskDays = 7;

  async reportData(account: T, dateRange: DateRange, config: DataImporterDataConfig): Promise<AsyncDataResponse> {
    return new DataResponse([]);
  }

  queries(account: T) {
    return {
      imports: [{}],
    };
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
    });

    const body = {
      filters: filtersSimple,
      config: report.config,
    };

    // Make request
    const connector = report.connector === 'facebook_instagram_ads' ? 'facebook_ads' : report.connector;
    const url = functionsURL + 'connectors-' + connector.replace('_', '-') + '-report?' + urlParams;

    console.log('Fetching report', url, JSON.stringify(body), accessToken);

    return fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        authorization: 'Bearer ' + accessToken,
      },
    }).then(async res => {
      if (!res.ok) {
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

      return res;
    });
  }

  abstract exportReports(
    account: T,
    exportData: any,
    reportsData: Dictionary<{report: any; request: Promise<Response>}>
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

      // Get destination account
      const accountSnapshot: any = await exportData.destinationAccount.get();
      if (!accountSnapshot.exists) {
        throw new ExportError(['Export destination account does not exist']);
      }

      const account = await this.provider.getAccount(accountSnapshot);
      const accessToken = await this.organizationAccessToken(exportData.organization);
      console.log('Export account:', account.id, account.name);

      // Get reports to export
      let reports: AdminDocumentReference[] = [];
      if (exportData.reportOrGroup === 'report') {
        reports.push(exportData.report);
      } else if (exportData.reportOrGroup === 'group') {
        reports = await exportsService.getReportGroup(exportData.report.id);
      }

      const reportsData: Dictionary<{report: any; request: Promise<Response>}> = {};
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

          // Add report/request
          const request = this.getReport(report, accessToken) as any;
          reportsData[r.id] = {report, request};
        })
      );

      // Export reports
      await this.exportReports(account, exportData, reportsData);
      await LogsService.log(snapshot.ref, 'exports.successExecution', {});
    } catch (e) {
      if (e instanceof ExportError) {
        // Log export errors
        exportStatus = 'error';
        console.log('Export errors:', e.messages);
        await Promise.all(
          e.messages.map(async error => {
            return LogsService.log(snapshot.ref, 'exports.errorExecution.' + exportData.destination, {error});
          })
        );
      } else {
        console.log(e);
        throw e;
      }
    }

    // Update export status
    await snapshot.ref.update({status: exportStatus, isRunning: false});

    return [];
  }

  async getTasks(timeOffset: number | null, organizations: Set<string>): Promise<InitialTask[]> {
    const now = new Date();
    now.setMinutes(0);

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
      return Math.abs(nextDate.getTime() - now.getTime()) < 60 * 1000;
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
