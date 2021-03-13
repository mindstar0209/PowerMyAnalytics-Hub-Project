import {InitialTask, Task, TaskManager} from './tasker';
import * as admin from 'firebase-admin';
import {tasksBucket} from '../../firebase';
import {CodedError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataConnector} from '../../connectors/base/base.connector';
import {sql, SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {File} from '@google-cloud/storage/build/src/file';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {mysqlDate} from '../../../../shared/utils/date/date';
import {SystemLogEntry} from '../../services/system-logs/system-logs.service';

const MAX_STORAGE_FILES = Math.pow(2, 30);

export class TaskerSQLDatabase implements TaskManager {
  readonly type: string = 'db';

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
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker === null && task.tracker) {
      console.log('Deleting files');
      const trackerFiles = await this.getTrackerFiles(task.query.tracker);
      await Promise.all(trackerFiles.map(f => f.delete().catch()));

      // Update the jobs log for finished job
      const jobLogEntry = new SystemLogEntry('jobs');
      jobLogEntry.insertId = task.jobId;
      await jobLogEntry.update({finishDate: mysqlDate(new Date())});
    }

    return [];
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
    const table = query.type + '_' + query.subType;

    const trackerFiles = await this.getTrackerFiles(tracker);
    if (trackerFiles.length === 0) {
      return [];
    }

    // Connect to custom database if refId is defined
    let db: SQLDatabaseService = sql;
    if (task.refId) {
      const organization = await OrganizationsService.organizationRef(task.refId).get();
      const sqlDatabase = organization.get('sqlDatabase');
      if (sqlDatabase) {
        db = await SQLDatabaseService.fromOrganizationSQL(sqlDatabase, task.refId);
      }
    }

    const metadataDateRanges: DateRange<string>[] = (await Promise.all(trackerFiles.map(f => f.getMetadata()))).map(m => m[0].metadata);
    const deletionDateRange: DateRange = {
      start: new Date(metadataDateRanges.map(r => r.start).reduce((a, b) => a < b ? a : b, 'z')),
      end: new Date(metadataDateRanges.map(r => r.end).reduce((a, b) => a > b ? a : b, '')),
    };

    // Only delete if not forced otherwise
    if (!runner.noOverride.has(query.subType)) {
      try {
        const where = runner.dateRangeInvariant.has(query.subType) ? undefined : `${runner.dateColumn} BETWEEN "${mysqlDate(deletionDateRange.start)}" AND "${mysqlDate(deletionDateRange.end)}"`;

        await db.remove(table, flatten(query.query, true), where);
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


    const filesChunks = chunkArray(trackerFiles, 50);
    for (const chunk of filesChunks) {
      const data = await this.getFilesData(chunk);
      console.log('Got all files data', data.length);

      await db.formatDataByTable(table, data); // Format data in place

      try {
        await db.insert(table, data);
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
    }

    if (task.refId) {
      await db.destroy();
    }

    return [];
  }

  /**
   * What tasks should run at a given time offset?
   */
  async getTasks(timeOffset: number | null, organizations: Set<string>, days?: number, from?: Date, subType?: string, isUsage?: boolean): Promise<InitialTask[]> {
    return [];
  }

  private getRunner(type: string): DataConnector {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.runnersByType[type];
  }

  private async getFilesData(files: File[]): Promise<any[]> {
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
    return data;
  }

  private async getTrackerFiles(tracker: string): Promise<File[]> {
    const query = {directory: tracker, maxResults: MAX_STORAGE_FILES, autoPaginate: true};
    try {
      return (await tasksBucket.getFiles(query))[0];
    } catch (e) {
      return [];
    }
  }
}
