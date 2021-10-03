import {Task} from '../../../../../../functions/src/background/tasker/tasker';
import {Scheduler} from '@pma-functions/core/src/scheduler/scheduler';
import {Connector} from '../connector/connector';
import {admin} from '@pma-functions/core/src/firebase';
import {DataResponse} from '../../../../../../functions/src/connectors/base/data-response/data-response';
import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {AuthorizationError, TryAgainSoonError, UnrecoverableError} from '../../../../../../functions/src/utils/errors/errors';
import {accountsService} from '../../../../../../functions/src/services';
import {wait} from '../../../../../../shared/utils/wait/wait';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {flatArrayList, isIterable} from '../../../../../../functions/src/utils/flat-array/flat-array';
import {chunkArrayIterator} from '../../../../../../functions/src/utils/chunk-array/chunk-array';
import {tasksBucket} from '../../../../../../functions/src/firebase';
import {ProviderAccountDocument} from '../account.document';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {ReportDataConfig} from '../../../../../../functions/src/connectors/base/base.connector';
import {ConnectorReport} from '../connector/report/connector.report';

export class ConnectorScheduler extends Scheduler {
  protected readonly accountParallelCounter: number | null = null;

  constructor(private connector: Connector) {
    super('connectors/' + connector.type);
  }

  canRun(task: Task, management: any): boolean {
    if (this.accountParallelCounter !== null) {
      const counter = management[task.refId] || 0;
      if (counter >= this.accountParallelCounter) {
        return false;
      }
    }

    if (task.auxiliary && 'async' in task.auxiliary) {
      if (task.time + this.connector.asyncPollingWait >= Date.now()) {
        return false;
      }
    }

    return super.canRun(task, management);
  }

  localPreRun(task: Task, management: Dictionary, isRunning = false): void {
    if (this.accountParallelCounter !== null) {
      if (!management[task.refId]) {
        management[task.refId] = 0;
      }
      management[task.refId]++;
    }
  }


  async getAccount(snapshot: DocumentSnapshot): Promise<ProviderAccountDocument> {
    try {
      return this.connector.provider.auth.getAccount(snapshot);
    } catch (e) {
      if (e instanceof AuthorizationError) {
        await this.provider.lostAccountCredentials(snapshot.data() as ProviderAccountDocument);
        throw new UnrecoverableError('Lost Account Credentials');
      } else {
        throw e;
      }
    }
  }

  getReporter(task: Task) {
    const reporter = this.connector.reports.find(r => r.type === task.subType);
    if (!reporter) {
      throw new UnrecoverableError(`Unknown report subType "${task.subType}"`);
    }
    return reporter;
  }

  async run(task: Task, snapshot: DocumentSnapshot): Promise<Task[]> {
    const account = await this.getAccount(snapshot);

    if (task.subType === 'config') {
      return this.runConfigTask(task, account);
    }

    const reporter = this.getReporter(task);

    const report: DataResponse = await this.runDataTask(reporter, task, account);
    this.memoryLog('After getting report data');

    // Is the report a complex one, creating multiple tables?
    const reportData: Dictionary<any[]> = isIterable(report.data) ? {'': report.data} : report.data;

    for (const [type, data] of Object.entries(reportData)) {
      const chunkBasePath = type === '' ? task.tracker : (task.tracker + '/' + type);
      const now = new Date();

      this.memoryLog('Saving data to file');
      const chunks = chunkArrayIterator(data, 10000);
      for (const chunk of chunks) {
        // Get chunk date range for metadata
        const chunkDateRange: DateRange = reporter.chunkDateRange(chunk);
        const metadata: Dictionary<string> = {
          start: chunkDateRange.start.toISOString(),
          end: chunkDateRange.end.toISOString()
        };

        if (chunk.length > 0) {
          // Save data to file
          this.memoryLog('Saving chunk');
          const chunkId = reporter.chunkId(chunk);

          // Add query parameters and dataFreshness date
          chunk.forEach(d => Object.assign(d, task.query, {dataFreshness: now}));

          const file = tasksBucket.file(`${chunkBasePath}/${chunkId}.json`);
          await file.save(JSON.stringify(chunk), {gzip: true, metadata: {metadata}});
        }
      }
    }

    return report.extras.map(e => e.mutate(task));
  }

  async runConfigTask(task: Task, account: ProviderAccountDocument) {
    try {
      await this.connector.config.get(account, true);
    } catch (e) {
      // If authorization error in config, don't run any future tasks until user logs in
      if (e instanceof AuthorizationError) {
        await this.connector.provider.auth.lostAccountCredentials(account);
      } else {
        throw e;
      }
    }
    return [];
  }

  async runDataTask(reporter: ConnectorReport, task: Task, account: ProviderAccountDocument): Promise<DataResponse> {
    const dataConfig: ReportDataConfig = {...task.query};
    const dates: DateRange = {
      start: new Date(task.dates.start),
      end: new Date(task.dates.end),
      exclusive: task.dates.exclusive,
    };

    if (task.auxiliary) {
      if (task.auxiliary.page) {
        dataConfig.page = task.auxiliary.page;
      }

      if (task.auxiliary.async) {
        const reportStatus = await reporter.asyncReportStatus(account, dates, dataConfig, task.auxiliary.async);
        if (reportStatus instanceof DataResponse) {
          return reportStatus;
        }

        if (!reportStatus) {
          throw new TryAgainSoonError('Report is not ready yet');
        }

        return reporter.asyncReportData(account, dates, dataConfig, task.auxiliary.async, reportStatus);
      }
    }

    return reporter.report(account, dates, dataConfig);
  }


  // THIS METHOD IS FOR DEBUGGING ONLY
  async runSync(task: Task, waitTime = 0): Promise<void> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();

    try {
      const newTasks = await this.run(task, snapshot);
      await wait(waitTime);
      await Promise.all(newTasks.map(t => this.runSync(t, waitTime)));
    } catch (e) {
      if (e.temporary) {
        await wait(waitTime);
        await this.runSync(task, waitTime);
      } else {
        throw e;
      }
    }
  }


  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker !== null || !task.tracker) {
      return super.postRun(task, managerRef, tracker);
    }

    const account = await accountsService.accountRef(task.refId).get();
    const accountOrgs: admin.firestore.DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = organizations.filter(o => o.get('sqlDatabase')).map((o: any) => o.id);
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    // TODO move to the database scheduler as a static method
    const dbTask = (t: Task, orgId: string) => {
      const dbT: Partial<Task> = {
        type: 'db',
        dates: t.dates,
        priority: true,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: t.tracker + '/db'
      };

      if (orgId) { // Organization warehouse
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT;
    };

    // If child tables, make DB task per table
    const reporter = this.getReporter(task);
    const children = reporter.children;
    if (children) {
      return flatArrayList(dbs.map(db => children.map(c => {
        const fakeTask = {...task, subType: c.type, tracker: task.tracker + '/' + c.type};
        return dbTask(fakeTask, db);
      })));
    }

    return dbs.map(db => dbTask(task, db));
  }
}
