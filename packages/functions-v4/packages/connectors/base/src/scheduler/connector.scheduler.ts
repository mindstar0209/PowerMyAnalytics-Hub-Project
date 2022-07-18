import {Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Connector} from '../connector/connector';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {accountsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList, isIterable} from '@pma-functions/shared/src/flat-array/flat-array';
import {ProviderAccountDocument} from '../account.document';
import {ConnectorReport} from '../connector/report/connector.report';
import {DataResponse} from '../data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';
import {DocumentReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Bucket} from '@google-cloud/storage';
import * as httpErrors from 'http-errors';

export interface ConnectorReportTask extends Task {
  collection: string;
  refId: string;
  dates: DateRange<string>;
}

export class ConnectorScheduler extends Scheduler {
  protected readonly accountParallelCounter: number | null = null;

  protected readonly tasksBucket: Bucket;

  constructor(
    private connector: Connector,
    rtdb: FirebaseDatabase,
    firestore: FirebaseFirestore,
    storage: FirebaseStorage
  ) {
    super('connectors/' + connector.type, rtdb, firestore, storage);
    this.tasksBucket = (storage as any).bucket('tasks-data-production');
  }

  canRun(task: ConnectorReportTask, management: any): boolean {
    if (this.accountParallelCounter !== null) {
      const counter = management[task.refId] || 0;
      if (counter >= this.accountParallelCounter) {
        return false;
      }
    }

    if (task.async) {
      const waitTime = this.connector.asyncPollingWait * Math.pow(2, task.tries || 0);
      if (task.time + waitTime >= Date.now()) {
        return false;
      }
    }

    return super.canRun(task, management);
  }

  localPreRun(task: ConnectorReportTask, management: Dictionary, isRunning = false): void {
    if (this.accountParallelCounter !== null) {
      if (!management[task.refId]) {
        management[task.refId] = 0;
      }
      management[task.refId]++;
    }
  }

  async getAccount(snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<ProviderAccountDocument> {
    try {
      return this.connector.provider.auth.getAccount(snapshot);
    } catch (e) {
      if (e instanceof httpErrors.Unauthorized) {
        await this.connector.provider.auth.lostAccountCredentials(snapshot.data() as ProviderAccountDocument);
        throw new UnrecoverableError('Lost Account Credentials');
      } else {
        throw e;
      }
    }
  }

  getReporter(task: ConnectorReportTask) {
    const reporter = this.connector.reports.find(r => r.type === task.type);
    if (!reporter) {
      throw new UnrecoverableError(`Unknown report type "${task.type}"`);
    }
    return reporter;
  }

  async run(task: ConnectorReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    const account = await this.getAccount(snapshot);

    if (task.type === 'config') {
      return this.runConfigTask(task, account);
    }

    const reporter = this.getReporter(task);

    const report: DataResponse = await this.runDataTask(reporter, task, account);
    this.memoryLog('After getting report data');

    // Is the report a complex one, creating multiple tables?
    const reportData: Dictionary<any[]> = isIterable(report.data) ? {'': report.data} : report.data;

    for (const [type, data] of Object.entries(reportData)) {
      const chunkBasePath = type === '' ? task.tracker : task.tracker + '/' + type;
      const now = new Date();

      this.memoryLog('Saving data to file');
      const chunks = chunkArrayIterator(data, 10000);
      for (const chunk of chunks) {
        // Get chunk date range for metadata
        const chunkDateRange: DateRange = reporter.chunkDateRange(chunk);
        const metadata: Dictionary<string> = {
          start: chunkDateRange.start.toISOString(),
          end: chunkDateRange.end.toISOString(),
        };

        if (chunk.length > 0) {
          // Save data to file
          this.memoryLog('Saving chunk');
          const chunkId = reporter.chunkId(chunk);

          // Add query parameters and dataFreshness date
          chunk.forEach(d => Object.assign(d, task.query, {dataFreshness: now}));

          const file = this.tasksBucket.file(`${chunkBasePath}/${chunkId}.json`);
          await file.save(JSON.stringify(chunk), {gzip: true, metadata: {metadata}});
        }
      }
    }

    return report.extras.map(e => e.mutate(task));
  }

  async runConfigTask(task: ConnectorReportTask, account: ProviderAccountDocument) {
    try {
      await this.connector.config.get(account, true);
    } catch (e) {
      // If authorization error in config, don't run any future tasks until user logs in
      if (e instanceof httpErrors.Unauthorized) {
        await this.connector.provider.auth.lostAccountCredentials(account);
      } else {
        throw e;
      }
    }
    return [];
  }

  async runDataTask(
    reporter: ConnectorReport,
    task: ConnectorReportTask,
    account: ProviderAccountDocument
  ): Promise<DataResponse> {
    const dataConfig: ReportDataConfig = {...task.query, type: task.type};
    const dates: DateRange = {
      start: new Date(task.dates.start),
      end: new Date(task.dates.end),
      exclusive: task.dates.exclusive,
    };

    if (task.page) {
      dataConfig.page = task.page;
    }

    if (task.async) {
      const reportStatus = await reporter.asyncReportStatus(account, dates, dataConfig, task.async);
      if (reportStatus instanceof DataResponse) {
        return reportStatus;
      }

      if (!reportStatus) {
        throw new TryAgainSoonError('Report is not ready yet');
      }

      return reporter.asyncReportData(account, dates, dataConfig, task.async, reportStatus);
    }

    return reporter.report(account, dates, dataConfig);
  }

  async postRun(task: ConnectorReportTask, tracker?: number | null): Promise<Task[]> {
    if (tracker !== null || !task.tracker) {
      return super.postRun(task, tracker);
    }

    const account = await accountsService.ref(task.refId).get();
    const accountOrgs: DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = organizations.filter(o => o.get('sqlDatabase')).map((o: any) => o.id);
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    // TODO move to the database scheduler as a static method
    const dbTask = (t: ConnectorReportTask, orgId: string) => {
      const dbT: Partial<ConnectorReportTask> = {
        type: 'db',
        dates: t.dates,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: t.tracker + '/db',
      };

      if (orgId) {
        // Organization warehouse
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT as Task;
    };

    // If child tables, make DB task per table
    const reporter = this.getReporter(task);
    const children = reporter.children;
    if (children) {
      return flatArrayList(
        dbs.map(db =>
          children.map(c => {
            const fakeTask = {...task, subType: c.type, tracker: task.tracker + '/' + c.type};
            return dbTask(fakeTask, db);
          })
        )
      );
    }

    return dbs.map(db => dbTask(task, db));
  }
}
