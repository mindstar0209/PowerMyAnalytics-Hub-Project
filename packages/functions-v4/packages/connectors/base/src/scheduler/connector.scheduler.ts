import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Connector} from '../connector/connector';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {accountsService, organizationsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList, isIterable} from '@pma-functions/shared/src/flat-array/flat-array';
import {ProviderAccountDocument} from '../account.document';
import {ConnectorReport, LifetimeConnectorReport} from '../connector/report/connector.report';
import {DataResponse} from '../data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import * as httpErrors from 'http-errors';
import {dayTime, timezoneDate, toShortISO} from '@pma/shared/utils/date/date';
import {v4 as uuid} from 'uuid';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import moment from 'moment-timezone';
import {DbTaskParams} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import * as functions from 'firebase-functions';
import {MAX_TIMEOUT_SECONDS} from 'firebase-functions';
import express from 'express';
import cors from 'cors';
import {errorMiddleware} from '@pma-functions/http/src/error.middleware';
import * as core from 'express-serve-static-core';
import {anyAuthMiddleware} from '@pma-functions/http/src/auth.middleware';
import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
import {accountMiddleware} from '@pma-functions/http/src/account.middleware';
import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';

export interface ConnectorReportJob extends Job {
  params: DbTaskParams;
}

export interface ConnectorReportTask extends Task, ConnectorReportJob {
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

  getReporter(task: ConnectorReportTask) {
    const reporter = this.connector.reports.find(r => r.type === task.type);
    if (!reporter) {
      throw new UnrecoverableError(`Unknown report type "${task.type}"`);
    }
    return reporter;
  }

  private getChildren(report: ConnectorReport) {
    return this.connector.reports.filter(r => r.parent && r.parent.type === report.type);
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

  async run(task: ConnectorReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    const account = await this.getAccount(snapshot);

    if (task.type === 'config') {
      return this.runConfigTask(task, account);
    }

    // TODO support coverage tasks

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

    // If child tables, make DB task per table
    const reporter = this.getReporter(task);
    const children = this.getChildren(reporter);
    if (children.length) {
      return flatArrayList(
        dbs.map(db =>
          children.map(c => {
            // create db task for the child table using the relevant tracker
            const fakeTask = {
              ...task,
              type: c.type,
              params: this.buildJobParams(c),
              tracker: `${task.tracker}/${c.type}`,
            };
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

  private accountConfigJob(account: ProviderAccountDocument): Job {
    return {
      type: 'config',
      refId: accountsService.id(account),
      collection: 'accounts',
    };
  }

  private accountReportJobs(
    account: ProviderAccountDocument,
    report: ConnectorReport,
    dateRange: DateRange<string>,
    query: Dictionary
  ): ConnectorReportJob[] {
    // clean query from timezone (we do not want timezone field for all our db tables)
    if (query.timezone) {
      delete query.timezone;
    }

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

    return splitDateRange(dates, report.maxReportDays).map((datesSplit: any) => ({
      type: report.type,
      refId: accountsService.id(account),
      collection: 'accounts',
      query,
      dates: datesSplit,
      params: this.buildJobParams(report),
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

  usage(account: ProviderAccountDocument): Dictionary<string> {
    return account.usage && this.connector.type in account.usage ? account.usage[this.connector.type] : {};
  }

  async periodicJobs() {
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
      // Add config tasks
      const accountHours = timezoneDate(account.timezone ?? 'UTC').getHours();
      if (accountHours === 22) {
        // Should run before other tasks to validate account credentials
        jobs.push(this.accountConfigJob(account));
      }

      // TODO support coverage tasks

      const usage = this.usage(account);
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

  /** Backfill **/
  async backfillRequest(req: express.Request, res: express.Response) {
    const account = await this.connector.getAccount(res);

    const usageKey = req.body.usageKey as string;
    const reportTypes = req.body.reportTypes as string[];
    const start = req.body.start as string;
    const end = req.body.end as string;

    if (!usageKey || !start || !end) {
      throw new httpErrors.BadRequest('Must send `connector`, `usageKey`, `start`, `end` parameters');
    }

    if (usageKey !== 'allUsage' && usageKey !== 'all') {
      account.usage = {[this.connector.type]: {[usageKey]: toShortISO(new Date())}};
    }
    const usage = this.usage(account);

    const jobs: Job[] = [];
    jobs.push(this.accountConfigJob(account));

    const dates = {start, end};
    for (const report of this.connector.reports) {
      // Create jobs only for reports that allow backfill
      if (!report.isBackfill) {
        continue;
      }

      // Create jobs only for requested report types
      if (reportTypes && reportTypes.length) {
        const childTables = this.getChildren(report).map(child => child.type);
        const isReportTypesIncludesReportChildTables = reportTypes.some(type => childTables.includes(type));

        const isReportTypesIncludesReport = reportTypes.includes(report.type);
        if (!isReportTypesIncludesReport && !isReportTypesIncludesReportChildTables) {
          continue;
        }
      }

      let queries;
      if (usageKey === 'all') {
        // Backfill all the account, regardless of usage
        queries = report.queries(account);
      } else {
        queries = report.usageQueries(account, usage, this.connector.config.mainKeys);
      }

      for (const query of queries) {
        jobs.push(...this.accountReportJobs(account, report, dates, query));
      }
    }

    // await this.createTasks(jobs, true);

    res.status(201).json({
      message: `Successfully created ${jobs.length} backfill jobs`,
    });
  }

  exportBackfillEndpoint(app: core.Express): void {
    const middleware = [
      anyAuthMiddleware(this.firestore!, this.connector.auth!),
      organizationMiddleware,
      accountMiddleware(this.firestore!),
      pageViewMiddleware(this.connector.type, 'backfill', 'Backfill ' + this.connector.metadata.title),
    ];
    app.post('/backfill', middleware, this.backfillRequest.bind(this));
  }

  exportIndexEndpoint(app: core.Express): void {
    app.get('/', (req, res) => {
      res.json({
        endpoints: ['/backfill'],
      });
    });
  }

  exportEndpoints(app: core.Express): void {
    this.exportIndexEndpoint(app);
    this.exportBackfillEndpoint(app);
  }

  exports() {
    const exportedFunctions = super.exports();

    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    this.exportEndpoints(app);
    app.use(errorMiddleware);

    const opts: functions.RuntimeOptions = {
      timeoutSeconds: MAX_TIMEOUT_SECONDS,
      memory: '256MB',
      secrets: this.secrets,
      invoker: 'public',
    };
    exportedFunctions.http = functions.runWith(opts).https.onRequest(app as any);

    return exportedFunctions;
  }
}
