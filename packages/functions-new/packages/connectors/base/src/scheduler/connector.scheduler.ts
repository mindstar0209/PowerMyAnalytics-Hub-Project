import {Task} from '../../../../../../functions/src/background/tasker/tasker';
import {Scheduler} from '@pma-functions/core/src/scheduler/scheduler';
import {Connector} from '../connector/connector';
import {admin} from '@pma-functions/core/src/firebase';
import {AsyncComplexResponse, complexDataResponse, DataResponse, DateSplitComplexResponse, PaginationComplexResponse} from '../../../../../../functions/src/connectors/base/data-response/data-response';
import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {AuthorizationError, TryAgainSoonError, UnrecoverableError} from '../../../../../../functions/src/utils/errors/errors';
import {dayTime, toShortISO} from '../../../../../../shared/utils/date/date';
import {accountsService, organizationsService} from '../../../../../../functions/src/services';
import {DataConnectorReport, ReportResponse} from '../../../../../../functions/src/connectors/base/report/base.report';
import {wait} from '../../../../../../shared/utils/wait/wait';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {currentTotalMemory} from '../../../../../../functions/src/utils/inspect/memory';
import {flatArrayList, isIterable} from '../../../../../../functions/src/utils/flat-array/flat-array';
import {chunkArrayIterator} from '../../../../../../functions/src/utils/chunk-array/chunk-array';
import {tasksBucket} from '../../../../../../functions/src/firebase';
import {ProviderAccountDocument} from '../account.document';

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

    return true;
  }

  localPreRun(task: Task, management: any, exists = false): void {
    if (this.accountParallelCounter !== null) {
      if (!management[task.refId]) {
        management[task.refId] = 0;
      }
      management[task.refId]++;
    }
  }


  async runDataTask(task: Task, account: ProviderAccountDocument): Promise<DataResponse> {
    const dataConfig: Dictionary = {...task.query, type: task.subType};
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
        const reportStatus = await this.asyncReportStatus(account, dates, dataConfig, task.auxiliary.async);
        if (reportStatus instanceof DataResponse) {
          return reportStatus;
        }
        if (!reportStatus) {
          throw new TryAgainSoonError('Report is not ready yet');
        }

        return this.asyncReportData(account, dates, dataConfig, task.auxiliary.async, reportStatus);
      }
    }

    return this.reportData(account, dates, dataConfig);
  }

  mutateTask(task: Task, extra: complexDataResponse): Task {
    const newTask = cloneDeep(task);
    newTask.auxiliary = newTask.auxiliary || {};
    if (extra instanceof AsyncComplexResponse) {
      newTask.auxiliary.async = extra.data;
    } else if (extra instanceof PaginationComplexResponse) {
      newTask.auxiliary.page = extra.page;
      delete newTask.failed; // reset failed counter for the next page
    } else if (extra instanceof DateSplitComplexResponse) {
      newTask.dates = {
        start: toShortISO(extra.start),
        end: toShortISO(extra.end),
        exclusive: newTask.dates.exclusive || false,
      };
      if (extra.resetAsync) {
        delete newTask.auxiliary;
      }
    } else {
      throw new UnrecoverableError('Unhandled async response type');
    }

    return newTask;
  }

  async runConfigTask(task: Task, account: T) {
    try {
      await this.accountConfig(account, true);
    } catch (e) {
      // If authorization error in config, don't run any future tasks until user logs in
      if (e instanceof AuthorizationError) {
        await this.provider.lostAccountCredentials(account);
      } else {
        throw e;
      }
    }
    return [];
  }

  async runReportTask(task: Task) {
    const accountSnapshot = await accountsService.accountRef(task.refId).get();
    const organizationSnapshot = await organizationsService.organizationRef(task.query.organizationId).get();

    const reportParams = this.reportRequestParams({
      query: JSON.parse(task.query.query),
      body: JSON.parse(task.query.body)
    } as any);
    const report = new DataConnectorReport(this, reportParams, organizationSnapshot);
    await report.init(accountSnapshot);

    const response = (await report.get()) as ReportResponse;
    return new DataResponse([response]);
  }


  async runSync(task: Task, waitTime = 0): Promise<void> {
    try {
      const newTasks = await this.run(task);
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

  calcChunkDateRange(type: string, data: Dictionary[]): DateRange {
    if (!this.dateRangeInvariant.has(type) && type !== 'report') {
      const dates = data.map(d => new Date(d[this.dateColumn]).getTime());
      return {
        start: new Date(dates.reduce((a, b) => Math.min(a, b), Infinity)), // Min date - Math.min causes call stack exceeded
        end: new Date(dates.reduce((a, b) => Math.max(a, b), -Infinity)), // Max date - Math.max causes call stack exceeded
      };
    } else {
      return {
        start: new Date(0),
        end: new Date(Date.now() + dayTime)
      };
    }
  }

  /**
   * Run a single task
   */
  async run(task: Task): Promise<Task[]> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }

    let account: T;
    try {
      account = await this.provider.getAccount(snapshot);
    } catch (e) {
      if (e instanceof AuthorizationError) {
        await this.provider.lostAccountCredentials(snapshot.data() as T);
        return [];
      } else {
        throw e;
      }
    }

    if (task.subType === 'config') {
      return this.runConfigTask(task, account);
    }

    console.log('[Memory] before run data', currentTotalMemory());
    const report = task.subType === 'report' ? await this.runReportTask(task) : await this.runDataTask(task, account);
    console.log('[Memory] after run data', currentTotalMemory());

    const reportData: Dictionary<any[]> = isIterable(report.data) ? {'': report.data} : report.data;

    for (const [type, data] of Object.entries(reportData)) {
      const chunkBasePath = type === '' ? task.tracker : (task.tracker + '/' + type);
      const now = new Date();

      console.log('Saving data to file', currentTotalMemory());
      const chunks = chunkArrayIterator(data, 10000);
      for (const chunk of chunks) {
        console.log('Saving data to file');

        if (this.tasksIncludeQuery) {
          chunk.forEach(d => Object.assign(d, task.query));
        }
        chunk.forEach(d => d.dataFreshness = now); // Add freshness date

        const chunkDateRange: DateRange = this.calcChunkDateRange(task.subType, chunk);
        const metadata: Dictionary<string> = {
          start: chunkDateRange.start.toISOString(),
          end: chunkDateRange.end.toISOString()
        };

        if (chunk.length > 0) {
          // Save data to file
          console.log('Saving chunk', currentTotalMemory());
          const strChunkPtr = {str: JSON.stringify(chunk)};
          const chunkId = this.calcChunkId(task.subType, chunk, strChunkPtr);

          const file = tasksBucket.file(chunkBasePath + '/' + chunkId + '.json');
          await file.save(strChunkPtr.str, {gzip: true, metadata: {metadata}});
        }
      }

    }

    return report.extras.map(e => this.mutateTask(task, e));
  }

  calcChunkId(type: string, chunk: any[], strChunkPtr: { str: string }): string | null {
    // Lifetime tasks have chunk ID by lifetime keys
    if (type in this.lifetimeReporting) {
      const keys = this.lifetimeReporting[type][1];
      const keysValue = keys.map(k => chunk.map(c => c[k]));
      return md5(JSON.stringify(keysValue));
    }

    // Otherwise, hash entire chunk str
    return md5(strChunkPtr.str);
  }

  /**
   * What should happen after a task is executed, to free the tasks lock, or insert to database
   */
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker !== null || !task.tracker) {
      return [];
    }

    if (task.subType === 'report') {
      return [];
    }

    if (task.collection !== 'accounts') {
      throw new Error('Only run DB tasks for accounts');
    }
    const account = await accountsService.accountRef(task.refId).get();
    const accountOrgs: admin.firestore.DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = organizations.filter(o => o.get('sqlDatabase')).map((o: any) => o.id);
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    const dbTask = (t: Task, orgId: string) => {
      const dbT: Partial<Task> = {
        type: 'db',
        dates: t.dates,
        priority: true,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: t.tracker + '/db'
      };
      if (orgId) {
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT;
    };

    // If child tables, make DB task per table
    if (task.subType in this.childTables) {
      const childTables = this.childTables[task.subType as S['type']] as S['type'][];
      return flatArrayList(dbs.map(db => childTables.map(c => {
        const fakeTask = {...task, subType: c, tracker: task.tracker + '/' + c};
        return dbTask(fakeTask, db);
      })));
    }

    return dbs.map(db => dbTask(task, db));
  }
}
