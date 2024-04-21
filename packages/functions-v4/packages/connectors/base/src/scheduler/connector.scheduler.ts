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
import type * as admin from 'firebase-admin';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import {cloneDeep} from 'lodash';
import * as functions from 'firebase-functions';
import {MAX_TIMEOUT_SECONDS, VALID_MEMORY_OPTIONS} from 'firebase-functions';
import express, {RequestHandler} from 'express';
import cors from 'cors';
import {errorMiddleware} from '@pma-functions/http/src/error.middleware';
import * as core from 'express-serve-static-core';
import {anyAuthMiddleware} from '@pma-functions/http/src/auth.middleware';
import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
import {accountMiddleware} from '@pma-functions/http/src/account.middleware';
import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';
import {getAccountNonCoverage, getLastRange} from "./coverage-gaps-finder/coverage-gaps-finder";

export interface ConnectorReportTask extends Task {
  collection: string;
  refId: string;
  dates: DateRange<string>;
}

export class ConnectorScheduler extends Scheduler {
  readonly accountParallelCounter: number | null = null;

  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '512MB';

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

    if (task.type === 'coverage') {
      return this.runCoverageTask(task, account);
    }

    const reporter = this.getReporter(task.type);

    const report: DataResponse = await this.runDataTask(reporter, task, account);
    memoryLog(`After getting report data (${report.type})`);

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

  async getMissingCoverageJobs(accounts: ProviderAccountDocument[]) {
    let jobs: Job[] = [];

    const allNonCoverage = await getAccountNonCoverage(this.connector.type, accounts);

    for (const account of accounts) {
      const accountId = accountsService.id(account);
      const nonCoverage = allNonCoverage[accountId];

      for (const report of this.connector.reports) {
        if (
          !(report.type in nonCoverage) ||
          report.kind === 'lifetime' ||
          report.isOverrideQueryDays ||
          report.kind === 'invariant'
        ) {
          continue;
        }

        // Create a job for the last gap of a query that in use
        const usage = this.usage(account);
        const queries = report.usageQueries(account, usage, this.connector.config.mainKeys);
        for (const query of queries) {
          const nc = nonCoverage[report.type][JSON.stringify(query)];
          if (nc && nc.size > 0) {
            const dateRange = getLastRange(nc);
            jobs = jobs.concat(this.accountReportJobs(account, report, dateRange, query));
          }
        }
      }
    }

    return jobs;
  }

  async runCoverageTask(task: ConnectorReportTask, account: ProviderAccountDocument) {
    const jobs = await this.getMissingCoverageJobs([account]);
    if (jobs.length > 0) {
      await this.createTasks(jobs, true);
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

  private accountConfigJob(account: ProviderAccountDocument): Job {
    return {
      type: 'config',
      refId: accountsService.id(account),
      collection: 'accounts',
    };
  }

  private accountCoverageJob(account: ProviderAccountDocument): Job {
    return {
      type: 'coverage',
      refId: accountsService.id(account),
      collection: 'accounts',
    };
  }

  accountReportJobs(
    account: ProviderAccountDocument,
    report: ConnectorReport,
    dateRange: DateRange<string>,
    query: Dictionary
  ): Job[] {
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

    const params = this.buildJobParams(report);

    // Find child reports
    const children = this.getChildren(report);
    if (children.length) {
      params.childTables = children.map(c => c.type);
    }

    const secondaryKey = report.maxReportDaysSecondaryKey;
    const secondaryValue = secondaryKey ? query[secondaryKey] : undefined;
    return splitDateRange(dates, report.maxReportDays, secondaryValue).map((datesSplit: any) => ({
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

  static taskDateRange(report: ConnectorReport, timezone?: string, _days?: number): DateRange<string> {
    const days = _days || report.defaultBackfillDays;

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
    const accounts = await accountsService.listActiveAccounts(this.connector.provider.type);

    memoryLog('Build periodic jobs');
    const jobs: Job[] = [];
    for await (const account of accounts) {
      // Add config tasks
      const accountHours = timezoneDate(account.timezone ?? 'UTC').getHours();
      if (accountHours === 22) {
        // Should run before other tasks to validate account credentials
        jobs.push(this.accountConfigJob(account));
      }

      // Add coverage tasks
      if (accountHours === 16) {
        jobs.push(this.accountCoverageJob(account));
      }

      const usage = this.usage(account);
      for (const report of this.connector.reports) {
        const dates = ConnectorScheduler.taskDateRange(report, account.timezone);

        const queries = report.periodicQueries(account, usage, this.connector.config.mainKeys);
        for (const query of queries) {
          jobs.push(...this.accountReportJobs(account, report, dates, query));
        }
      }
    }

    memoryLog('Periodic jobs', jobs.length);

    return jobs;
  }

  /** Backfill **/
  async backfillRequest(req: express.Request, res: express.Response) {
    const account = await this.connector.getAccount(res);

    const usageKey = req.body.usageKey as string;
    if (!usageKey) {
      throw new httpErrors.BadRequest('Must send `usageKey`');
    }

    const jobs: Job[] = [];
    if (usageKey === 'config') {
      jobs.push(this.accountConfigJob(account));
    } else {
      if (usageKey !== 'allUsage' && usageKey !== 'all') {
        account.usage = {[this.connector.type]: {[usageKey]: toShortISO(new Date())}};
      }
      const usage = this.usage(account);

      for (const report of this.connector.reports) {
        // Create jobs only for reports that allow backfill
        if (!report.isBackfill) {
          continue;
        }

        // Create jobs only for requested report types
        const reportTypes = req.body.reportTypes as string[];
        if (reportTypes && reportTypes.length) {
          const childTables = this.getChildren(report).map(child => child.type);
          const isReportTypesIncludesReportChildTables = reportTypes.some(type => childTables.includes(type));

          const isReportTypesIncludesReport = reportTypes.includes(report.type);
          if (!isReportTypesIncludesReport && !isReportTypesIncludesReportChildTables) {
            continue;
          }
        }

        let queries, dates;
        if (usageKey === 'all') {
          // Backfill all the account, regardless of usage
          if (req.body.before && req.body.after) {
            queries = report.newQueries(req.body.before, req.body.after);
          } else {
            queries = report.queries(account);
          }

          dates = ConnectorScheduler.taskDateRange(report, account.timezone, report.firstBackfillDays);
        } else {
          queries = report.usageQueries(account, usage, this.connector.config.mainKeys);

          const start = req.body.start as string;
          const end = req.body.end as string;
          if (!start || !end) {
            throw new httpErrors.BadRequest('Must send `start`, `end` parameters');
          }
          dates = {start, end};
        }

        for (const query of queries) {
          jobs.push(...this.accountReportJobs(account, report, dates, query));
        }
      }
    }

    await this.createTasks(jobs, true);

    res.status(201).json({
      message: `Successfully created ${jobs.length} backfill jobs`,
    });
  }

  // Allow only internal requests to backfill "all" (all sub-accounts for 13 months)
  backfillAllMiddleware: RequestHandler = async (req, res, next) => {
    if (!res.locals.internal && req.body.usageKey === 'all') {
      throw new httpErrors.Unauthorized('Backfill all account is not allowed');
    }

    next();
  };

  exportBackfillEndpoint(app: core.Express): void {
    const middleware = [
      anyAuthMiddleware(this.firestore!, this.connector.auth!),
      this.backfillAllMiddleware,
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
      memory: '512MB',
      secrets: this.secrets.concat(['INTERNAL_ROUTING_KEY']),
      invoker: 'public',
    };
    exportedFunctions.http = functions.runWith(opts).https.onRequest(app as any);

    return exportedFunctions;
  }
}
