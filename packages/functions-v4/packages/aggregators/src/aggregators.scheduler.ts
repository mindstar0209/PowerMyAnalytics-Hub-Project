import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {accountsService, organizationsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {isIterable} from '@pma-functions/shared/src/flat-array/flat-array';
import {ProviderAccountDocument} from '../account.document';
import {DataResponse} from '../data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {dayTime} from '@pma/shared/utils/date/date';
import {v4 as uuid} from 'uuid';
import {DbTaskParams} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

export interface AggregatorsReportJob extends Job {
  params: DbTaskParams;
}

export interface AggregatorsReportTask extends Task, AggregatorsReportJob {
  collection: string;
  refId: string;
  dates: DateRange<string>;
}

export class AggregatorsScheduler extends Scheduler {
  // secrets = this.connector.secrets; // TODO routing key

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    super(`aggregators`, rtdb, firestore, storage);
  }

  private chunkDateRange(chunk: Dictionary[], params: DbTaskParams): DateRange {
    if (params.override === 'all') {
      return {
        start: new Date(0),
        end: new Date(Date.now() + dayTime),
      };
    }

    const dates = chunk.map(d => new Date(d[params.dateColumn]).getTime());
    return {
      start: new Date(dates.reduce((a, b) => Math.min(a, b), Infinity)), // Min date - Math.min causes call stack exceeded
      end: new Date(dates.reduce((a, b) => Math.max(a, b), -Infinity)), // Max date - Math.max causes call stack exceeded
    };
  }

  async run(task: AggregatorsReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    if (task.type === 'config') {
      return this.runConfigTask(task);
    }

    const report: DataResponse = await this.runDataTask(task);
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
        const chunkDateRange: DateRange = this.chunkDateRange(chunk, task.params);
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

          const file = this.bucket.file(`${chunkBasePath}/${chunkId}.json`);
          await file.save(JSON.stringify(chunk), {gzip: true, metadata: {metadata}});
        }
      }
    }

    return report.extras.map(e => e.mutate(task));
  }

  async runConfigTask(task: AggregatorsReportTask) {
    // TODO query config endpoint
    return []; // TODO return report tasks
  }

  async runDataTask(task: AggregatorsReportTask): Promise<DataResponse> {
    const dataConfig: ReportDataConfig = {...task.query, type: task.type};
    const dates: DateRange = {
      start: new Date(task.dates.start),
      end: new Date(task.dates.end),
      exclusive: task.dates.exclusive,
    };

    // TODO query report endpoint
    return reporter.report(account, dates, dataConfig);
  }

  async postRun(
    task: ConnectorReportTask,
    tracker?: number | null,
    manageRef?: admin.database.Reference
  ): Promise<Task[]> {
    if (tracker !== null || !task.tracker) {
      return super.postRun(task, tracker);
    }

    const account = await accountsService.ref(task.refId).get();
    const accountOrgs: DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = [];
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    const dbTask = (t: ConnectorReportTask, orgId: string) => {
      const dbT: Partial<ConnectorReportTask> = {
        type: 'db',
        queue: 'db',
        dates: t.dates,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: `${t.tracker}/db`,
      };

      if (orgId) {
        // Organization warehouse
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT as Task;
    };

    return dbs.map(db => dbTask(task, db));
  }

  private buildJobParams(type: string, dateColumn: string): DbTaskParams {
    return {
      table: `aggregators_${type}`,
      dateColumn, // TODO specify connector date column
      override: 'dates',
    };
  }

  async periodicJobs() {
    const connectorType = this.connector.type.replace(/_/g, '-');

    let accounts: ProviderAccountDocument[] = await accountsService.listBy('type', this.connector.provider.type);

    // Filter out accounts not belonging to any active organization
    const activateOrganizations = new Set(await organizationsService.listActiveIds());
    accounts = accounts.filter(
      a =>
        a.organizations &&
        a.organizations.length > 0 &&
        a.organizations.map(org => org.id).some(id => activateOrganizations.has(id))
    );

    accounts = accounts.filter(account => !account.token.invalid);

    const jobs: Job[] = [];
    for (const account of accounts) {
      jobs.push({
        type: 'aggregators',
        tracker: `aggregators/${uuid()}`, // TODO move to report task, don't need tracker here
        query: {connectorType, account: '', subaccount: ''}, // TODO build query
      });
    }

    return jobs;
  }
}
