import {DbTaskParams, Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Connector} from '../connector/connector';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {accountsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {ProviderAccountDocument} from '../account.document';
import {ConnectorReport, LifetimeConnectorReport} from '../connector/report/connector.report';
import {DataResponse} from '../data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import * as httpErrors from 'http-errors';
import {timezoneDate, toShortISO} from '@pma/shared/utils/date/date';
import {v4 as uuid} from 'uuid';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import moment from 'moment-timezone';
import {dbTask, saveToFile} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import {cloneDeep} from 'lodash';

export interface ConnectorReportTask extends Task {
  collection: string;
  refId: string;
  dates: DateRange<string>;
}

export class ConnectorScheduler extends Scheduler {
  readonly accountParallelCounter: number | null = null;

  secrets = this.connector.secrets;

  constructor(private connector: Connector, rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    const connectorType = connector.type.replace(/_/g, '-');
    super(`connectors-${connectorType}-scheduler`, rtdb, firestore, storage);
  }

  async canRun(task: ConnectorReportTask, manageRef: admin.database.Reference) {
    let canRun = true;

    if (this.accountParallelCounter) {
      const ref = manageRef.child(task.refId);
      await ref.transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock && currentSec - lock.sec < 540) {
          // just in case, if lock is older than 9 minutes, reset it
          if (lock.count < this.accountParallelCounter!) {
            return {sec: lock.sec, count: ++lock.count};
          } else {
            canRun = false; // can't run
            return; // Abort transaction
          }
        }
        return {sec: currentSec, count: 1};
      });
    }

    return canRun;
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

  getReporter(type: string) {
    const reporter = this.connector.reports.find(r => r.type === type);
    if (!reporter) {
      throw new UnrecoverableError(`Unknown report type "${type}"`);
    }
    return reporter;
  }

  private getChildren(report: ConnectorReport) {
    return this.connector.reports.filter(r => r.parent && r.parent.type === report.type);
  }

  async run(task: ConnectorReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    const account = await this.getAccount(snapshot);

    if (task.type === 'config') {
      return this.runConfigTask(task, account);
    }

    const reporter = this.getReporter(task.type);

    const report: DataResponse = await this.runDataTask(reporter, task, account);
    memoryLog('After getting report data');

    const groupKeys = reporter instanceof LifetimeConnectorReport ? reporter.groupKeys : undefined; // for lifetime report chunkId calculation
    await saveToFile(report, task, this.bucket, groupKeys);

    return report.extras.map(e => e.mutate(task));
  }

  async runConfigTask(task: ConnectorReportTask, account: ProviderAccountDocument) {
    try {
      // check account keys (basically for accounts that ar not making http requests during config)
      await this.connector.provider.auth.account(account.token);

      await this.connector.config.get(account, true);
    } catch (e) {
      // If authorization error in config, don't run any future tasks until user re-authenticates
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

  async postRun(
    task: ConnectorReportTask,
    tracker?: number | null,
    manageRef?: admin.database.Reference
  ): Promise<Task[]> {
    if (manageRef) {
      if (this.accountParallelCounter) {
        const ref = manageRef.child(task.refId);
        await ref.transaction(lock => {
          if (lock) {
            return {sec: lock.sec, count: lock.count > 0 ? --lock.count : 0};
          } else {
            return lock; // Abort transaction
          }
        });
      }
    }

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

    // If child tables, make DB task per table
    const childTables = task.params!.childTables ?? [];
    if (childTables.length) {
      return flatArrayList(
        dbs.map(db =>
          childTables.map(c => {
            const childReport = this.getReporter(c);

            // create db task for the child table using the relevant tracker
            const fakeTask = cloneDeep(task);
            fakeTask.type = childReport.type;
            fakeTask.params = this.buildJobParams(childReport);
            fakeTask.tracker = `${task.tracker}/${childReport.type}`;

            return dbTask(fakeTask, db);
          })
        )
      );
    }

    return dbs.map(db => dbTask(task, db));
  }

  private buildJobParams(report: ConnectorReport): DbTaskParams {
    return {
      table: `${this.connector.type}_${report.type}`,
      dateColumn: report instanceof LifetimeConnectorReport ? report.snapshotDateColumn : report.dateColumns[0],
      override: !report.isOverrideDb ? 'none' : report.kind === 'invariant' ? 'all' : 'dates',
    };
  }

  accountReportJobs(
    account: ProviderAccountDocument,
    report: ConnectorReport,
    dateRange: DateRange<string>,
    query: Dictionary
  ): Job[] {
    // dateRange should be immutable
    const dates: DateRange = {
      start: new Date(dateRange.start),
      end: new Date(dateRange.end),
    };

    if (report.isDateRangeExclusive) {
      dates.exclusive = true;
      dates.end.setDate(dates.end.getDate() + 1);
    } else {
      dates.exclusive = false;
    }

    // If the date range doesn't matter, set it to today
    if (report.kind === 'invariant') {
      dates.end = dates.start = new Date();
    }

    const params = this.buildJobParams(report);

    // Find child reports
    const children = this.getChildren(report);
    if (children.length) {
      params.childTables = children.map(c => c.type);
    }
    const secondaryKey = report.dateRangeSensitiveSecondaryKey;
    const secondaryValue = secondaryKey ? query[secondaryKey] : undefined;

    return splitDateRange(dates, report.maxReportDays, report.type, secondaryValue).map((datesSplit: any) => ({
      type: report.type,
      refId: accountsService.id(account),
      collection: 'accounts',
      query,
      dates: datesSplit,
      params,
      tracker: `${this.path}/tracker/${report.type}/${uuid()}`,
    }));
  }

  // Helper function for creating tasks using playground
  async addAccountReportJobs(
    account: ProviderAccountDocument,
    report: ConnectorReport,
    dateRange: DateRange<string>,
    query: Dictionary
  ) {
    const jobs = this.accountReportJobs(account, report, dateRange, query);
    return this.createTasks(jobs, true);
  }

  static taskDateRange(report: ConnectorReport, timezone?: string): DateRange<string> {
    const days = report.defaultBackfillDays;

    // Because today isn't over yet, lets get data up to yesterday
    let now = moment();
    if (timezone) {
      now = now.tz(timezone);
    }
    const endDate = now.set({hour: 0, minute: 0, second: 0, millisecond: -1});
    const startDate = endDate.clone().add(-days, 'days');

    return {
      start: toShortISO(startDate),
      end: toShortISO(endDate),
    };
  }

  async periodicJobs() {
    const accounts = await accountsService.listActiveAccounts(this.connector.provider.type);

    const jobs: Job[] = [];
    for (const account of accounts) {
      // Add config tasks
      const accountHours = timezoneDate(account.timezone ?? 'UTC').getHours();
      if (accountHours === 22) {
        // Should run before other tasks to validate account credentials
        jobs.push({
          type: 'config',
          refId: accountsService.id(account),
          collection: 'accounts',
        });
      }

      // TODO support coverage tasks

      const usage: Dictionary<string> =
        account.usage && this.connector.type in account.usage ? account.usage[this.connector.type] : {};

      for (const report of this.connector.reports) {
        const dates = ConnectorScheduler.taskDateRange(report, account.timezone);

        const queries = report.periodicQueries(account, usage, this.connector.config.mainKeys);
        for (const query of queries) {
          jobs.push(...this.accountReportJobs(account, report, dates, query));
        }
      }
    }

    return jobs;
  }
}
