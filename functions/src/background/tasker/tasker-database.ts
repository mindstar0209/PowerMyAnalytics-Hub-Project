import {InitialTask, Task, TaskManager} from './tasker';
import * as admin from 'firebase-admin';
import {tasksBucket} from '../../../firebase';
import {CodedError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataConnector} from '../../connectors/base/base.connector';
import {sql} from '../../services/sql-database/sql-database.service';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime} from '../../../../shared/utils/date/date';
import {File} from '@google-cloud/storage/build/src/file';


export class TaskerSQLDatabase implements TaskManager {
  readonly type: string = 'db';

  readonly asyncPrefix: string = 'zzzz';

  private runnersByType: Dictionary<DataConnector> = {};


  constructor(private runners: DataConnector[]) {
    this.runners.forEach(runner => {
      this.runnersByType[runner.type] = runner;
    });
  }

  /**
   * Can we run a given task currently?
   */
  canRun(task: Task, management: Dictionary<number>): boolean {
    return true;
    // const key = task.query.type + '_' + task.query.subType;
    //
    // let counter = management[key] || 0;
    // return counter < 30; // 30 DB tasks, no real reason
  }

  /**
   * What should happen before a task is executed, to lock other tasks from getting in
   */
  localPreRun(task: Task, management: any): void {
    const key = task.query.type + '_' + task.query.subType;

    if (!management[key]) {
      management[key] = 0;
    }
    management[key]++;
  }

  /**
   * What should happen before a task is executed, to lock other tasks from getting in
   */
  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    // const key = task.query.type + '_' + task.query.subType;
    // await managerRef.child(key).transaction(c => (c || 0) + 1);
  }

  /**
   * What should happen after a task is executed, to free the tasks lock, or insert to database
   */
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number) {
    // const key = task.query.type + '_' + task.query.subType;
    // await managerRef.child(key).transaction(c => Math.max((c || 0) - 1, 0) || null);
    return [];
  }


  private getRunner(type: string): DataConnector {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.runnersByType[type];
  }

  private async getAllTrackerData(tracker: string): Promise<{ files: File[], filesData: any[], isNext: boolean }> {
    const MAX_PAGE = 50;

    const query = {directory: tracker, maxResults: MAX_PAGE + 1};
    let files: File[];
    try {
      files = (await tasksBucket.getFiles(query))[0];
    } catch (e) {
      return {files: [], filesData: [], isNext: false};
    }

    const isNext = files.length > MAX_PAGE;
    if (isNext) {
      console.log(`Batching only ${MAX_PAGE} files`);
      files = files.slice(0, MAX_PAGE);
    }

    const fileNames = files.map(({name}) => name);
    console.log('File names', fileNames);
    const filesText = await Promise.all(fileNames.map(async (name) => String(await tasksBucket.file(name).download())));

    const filesJson = filesText.map(text => JSON.parse(text));
    filesJson.forEach(json => {
      if (!Array.isArray(json)) {
        throw new UnrecoverableError('File must contain an array');
      }
    });

    const data = filesJson.reduce((a, b) => a.concat(b), []).map((d: Dictionary) => flatten(d));
    data.forEach((datum: any) => {
      if ('id' in datum) {
        throw new UnrecoverableError('File can\'t contain `id`');
      }
    });

    return {files, filesData: data, isNext};
  }

  getDeletionDateRange(task: Task, data: Dictionary[], runner: DataConnector): DateRange {
    if (!runner.dateRangeInvariant.has(task.subType)) {
      const dates = data.map(d => new Date(d[runner.dateColumn]).getTime());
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
    const query: Task = task.query;
    const tracker = query.tracker;
    if (!tracker) {
      throw new UnrecoverableError('Database task created, but no tracker supplied');
    }

    const runner = this.getRunner(query.type);
    const {files, filesData, isNext} = await this.getAllTrackerData(tracker);

    if (filesData.length === 0) {
      return [];
    }

    console.log('Got all files data', filesData.length);

    const table = query.type + '_' + query.subType;
    const data = await sql.formatDataByTable(table, filesData);

    const auxDelete = !task.auxiliary || task.auxiliary.delete !== false;

    // Only delete if not forced otherwise
    if (!runner.noOverride.has(query.subType) && auxDelete) {
      const dateRange = this.getDeletionDateRange(query, data, runner);

      const formatDate = (date: Date) => date.toISOString().substr(0, 19).replace('T', ' ');

      try {
        const where = runner.dateRangeInvariant.has(query.subType) ? undefined : `${runner.dateColumn} BETWEEN "${formatDate(dateRange.start)}" AND "${formatDate(dateRange.end)}"`;

        await sql.remove(table, flatten(query.query, true), where);
      } catch (e) {
        if (e.code === 'ER_OPTION_PREVENTS_STATEMENT') {
          console.warn(e);
          throw new TryAgainSoonError('Database is in read only mode');
        }

        if (e.code !== 'ER_NO_SUCH_TABLE') {
          console.error('Could not clear the database');
          throw e;
        }
      }
    }

    try {
      await sql.insert(table, data);
      console.log('Updated the database');
    } catch (e) {
      if (e.code === 'ER_DATA_TOO_LONG') {
        const field = e.message.split('\'')[1];
        const maxLength = data.map(d => String(d[field]).length).reduce((a, b) => Math.max(a, b), 0);
        throw new CodedError(e.code, e.message + ' - Max length found - ' + maxLength);
      }

      console.error('Could not update the database');
      throw e;
    }

    console.log('Deleting files');
    await Promise.all(files.map(f => f.delete().catch()));

    if (isNext) {
      task.auxiliary = {delete: false};
      return [task];
    } else {
      console.log('Deleting tracker');
      await admin.database().ref().child(tracker).remove();
      return []; // No new tasks
    }
  }

  /**
   * What tasks should run at a given time offset?
   */
  async getTasks(timeOffset: number | null, organizations: Set<string>, days?: number, from?: Date, subType?: string, isUsage?: boolean): Promise<InitialTask[]> {
    return [];
  }
}
