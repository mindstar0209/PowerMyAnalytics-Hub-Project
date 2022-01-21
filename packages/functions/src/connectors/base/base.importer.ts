import {ProviderAccountDocument} from './account.document';
import {ConnectorOAuthProvider} from './base.oauth';
import {DataConnector, ReportDataConfig} from './base.connector';
import {AsyncDataResponse, DataResponse} from './data-response/data-response';
import {DateRange} from '../../utils/cache-live-range/cache-live-range';
import {InitialTask, Task} from '../../background/tasker/tasker';
import {currentTotalMemory} from '../../utils/inspect/memory';
import * as parser from 'cron-parser';
import {exportsService} from '../../services';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import * as admin from 'firebase-admin';
import {firestore} from 'firebase-admin';
import {ExportError, UnrecoverableError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {functionsURL} from '../../firebase';
import fetch from 'node-fetch';
import {OrganizationDocument} from '../../../../shared/types/organization/organization.document';
import {UserDocument} from '../../../../shared/types/user';
import DocumentReference = firestore.DocumentReference;
import {LogsService} from '../../services/logs/logs.service';
import {ExportDocument} from '../../../../shared/types/exports';
import {AdminDocumentReference} from '../../../../shared/types/document-reference';

export type DataImporterTypes = 'imports';

export interface DataImporterDataConfig extends ReportDataConfig {
  type: DataImporterTypes;
}

export abstract class DataImporter<T extends ProviderAccountDocument = ProviderAccountDocument, R extends ConnectorOAuthProvider<T> = ConnectorOAuthProvider<T>> extends DataConnector<T, R> {
  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: ''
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
      imports: [{}]
    };
  }

  async getReport(report: any, accessToken: string) { // TODO replace any with REport Document

    const urlParams = new URLSearchParams({
      organizationId: report.organization.id,
      accountId: report.accountId,
      fields: report.fields.join(','),
      options: JSON.stringify({
        orderBy: report.options.orderBy,
        descending: report.options.descending,
        limit: report.options.limit
      }),
      start: report.dateRange.dateStart,
      end: report.dateRange.dateEnd,
      aggregate: '',
      source: `exports_${this.type}`
    });
    const body = {
      filters: report.filters,
      config: report.config
    };

    const url = functionsURL + 'connectors-' + report.connector.replace('_', '-') + '-report?' + urlParams;

    return fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        authorization: 'Bearer ' + accessToken
      }
    });
  }

  abstract exportReports(account: T, exportData: any, reportsData: Dictionary<{report: any, request: Promise<Response>}>): Promise<void>;

  async organizationAccessToken(organizationRef: DocumentReference): Promise<string> {
    const organizationSnap = await organizationRef.get();
    if (!organizationSnap.exists) {
      throw new UnrecoverableError('Reference for organization doesn\'t exist');
    }
    const organization = organizationSnap.data() as OrganizationDocument;
    const users = Object.keys(organization.users);
    if (users.length === 0) {
      throw new UnrecoverableError('Organization has no users');
    }
    const userSnap = await admin.firestore().collection('users').doc(users[0]).get();
    if (!userSnap.exists) {
      throw new UnrecoverableError('Reference for organization doesn\'t exist');
    }
    const user = userSnap.data() as UserDocument;

    return user.apiToken;
  }

  async run(task: Task): Promise<Task[]> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }

    // Get export
    const exportData = snapshot.data() as ExportDocument;
    exportData.id = snapshot.id;
    console.log('Export:', exportData.id, exportData.destination, exportData.organization.id, exportData.destinationAccount.id, exportData.report.id);

    const accountSnapshot = await exportData.destinationAccount.get();
    if (!accountSnapshot.exists) {
      throw new Error('Destination account does not exist');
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

    const reportsData: Dictionary<{report: any, request: Promise<Response>}> = {};
    await Promise.all(reports.map(async r => {
      const snap = await r.get();
      if (!snap.exists) {
        throw new Error('Trying to export a non-existing report');
      }

      const request = this.getReport(snap.data(), accessToken) as any;
      reportsData[r.id] = {report: snap.data(), request};
    }));

    try {
      await this.exportReports(account, exportData, reportsData);
    } catch(e) {
      if (e instanceof ExportError) {
        // Log export errors
        console.log('Export errors:', e.messages);
        await Promise.all(e.messages.map(async error => {
          return LogsService.log(snapshot.ref, 'exports.errorExecution', {error});
        }));
      } else {
        console.log(e);
        throw e;
      }
    }
    
    return [];
  }

  async getTasks(timeOffset: number | null, organizations: Set<string>): Promise<InitialTask[]> {
    const now = new Date();

    const almostNow = new Date();
    almostNow.setMinutes(-1); // Last hour at 59 minutes

    let exports = await exportsService.listByDestination(this.type) as ExportDocument[];
    console.log('Got all exports', currentTotalMemory(), exports.length);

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
      dates: {start: now, end: now, exclusive: false}
    }));
  }

  exports(): { [key: string]: any } {
    return {
      config: this.exportConfig()
    };
  }
}
