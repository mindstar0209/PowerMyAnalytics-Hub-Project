import {InitialTask, Task, TaskManager} from './tasker';
import * as admin from 'firebase-admin';
import {tasksBucket} from '../../firebase';
import {CodedError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataConnector} from '../../connectors/base/base.connector';
import {SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {mysqlDate} from '../../../../shared/utils/date/date';
import {SystemLogEntry} from '../../services/system-logs/system-logs.service';
import {flatArrayList, mapGenerator} from '../../utils/flat-array/flat-array';
import {organizationsService, sql} from '../../services';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {GetFilesOptions, File} from '@google-cloud/storage';
const blueBird = require('bluebird');

export class TaskerSQLDatabase implements TaskManager {
  readonly type: string = 'db';

  asyncPrefix = 'zzzz';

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

  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    return;
  }

  /**
   * What should happen after a task is executed, to free the tasks lock, or insert to database
   */
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null) {
    if (tracker === null && task.tracker) {
      console.log('Deleting files');
      const trackerFiles = await this.getTrackerFiles(task.query.tracker);
      await blueBird.map(trackerFiles, (f: File) => f.delete().catch(), {concurrency: 2500});

      // Update the jobs log for a finished job
      const jobLogEntry = new SystemLogEntry(sql, 'jobs');
      jobLogEntry.insertId = task.jobId;
      await jobLogEntry.update({finishDate: mysqlDate(new Date()), status: 'succeeded'});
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
    console.log('Files found', trackerFiles.length);
    if (trackerFiles.length === 0) {
      return [];
    }

    // Connect to custom database if refId is defined
    let db: SQLDatabaseService = sql;
    if (task.refId) {
      const organization = await organizationsService.organizationRef(task.refId).get();
      const sqlDatabase = organization.get('sqlDatabase');
      if (sqlDatabase) {
        db = await SQLDatabaseService.fromOrganizationSQL(sqlDatabase, task.refId);
      }
    }

    // Getting all files metadata at once can fail
    const metadata: {start: string; end: string; size: string}[] = [];
    for (const trackerFilesChunk of chunkArray(trackerFiles, 200)) {
      for (const m of await Promise.all(trackerFilesChunk.map(f => f.getMetadata()))) {
        metadata.push({
          ...m[0].metadata,
          size: m[0].size,
        });
      }
      console.log('trackerFilesChunk');
    }

    const deletionDateRange: DateRange = {
      start: new Date(metadata.map(r => r.start).reduce((a, b) => (a < b ? a : b), 'z')),
      end: new Date(metadata.map(r => r.end).reduce((a, b) => (a > b ? a : b), '')),
    };

    // Only delete if not forced otherwise
    if (!runner.noOverride.has(query.subType)) {
      const start = mysqlDate(deletionDateRange.start);
      const end = mysqlDate(deletionDateRange.end);
      try {
        const where = runner.dateRangeInvariant.has(query.subType)
          ? undefined
          : `${runner.dateColumn} BETWEEN "${start}" AND "${end}"`;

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

    // Smart chunks based on file sizes
    const filesChunks = [];
    let chunk = [],
      chunkSize = 0;
    const printChunk = () => console.log('Chunk', chunk.length, (chunkSize / 1000 / 1000).toFixed(2) + 'MB');
    for (let i = 0; i < trackerFiles.length; i++) {
      chunk.push(trackerFiles[i]);
      chunkSize += Number(metadata[i].size);
      if (chunkSize > 5 * 1000 * 1000) {
        // 5MB GZIP compressed (more like 100MB uncompressed)
        filesChunks.push(chunk);
        printChunk();
        chunk = [];
        chunkSize = 0;
      }
    }
    if (chunk.length > 0) {
      filesChunks.push(chunk);
      printChunk();
    }

    // Iterate chunks, process and insert
    for (const chunk of filesChunks) {
      const data: any[] = Array.from(await this.getFilesData(chunk));
      console.log('Got all files data', data.length);
      await db.formatDataByTable(table, data); // Format data in place

      try {
        await db.insert(table, data);
        console.log('Updated the database');
      } catch (e) {
        if (e.code === 'ER_DATA_TOO_LONG') {
          const field = e.message.split("'")[1];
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
  async getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]> {
    return [];
  }

  private getRunner(type: string): DataConnector {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.runnersByType[type];
  }

  private async getFilesData(files: File[]): Promise<Generator> {
    const fileNames = files.map(({name}) => name);
    console.log('File names', fileNames);

    const filesText = await blueBird.map(
      fileNames,
      async (name: string) => String(await tasksBucket.file(name).download()),
      {
        concurrency: 2500,
      }
    );

    const filesJson = filesText.map((text: string) => JSON.parse(text));
    filesJson.forEach((json: any) => {
      if (!Array.isArray(json)) {
        throw new UnrecoverableError('File must contain an array');
      }
    });

    const data = flatArrayList(filesJson);

    data.forEach((datum: any) => {
      if ('id' in datum) {
        throw new UnrecoverableError("File can't contain `id`");
      }
    });

    return mapGenerator(data, (d: Dictionary) => flatten(d));
  }

  private async getTrackerFiles(tracker: string): Promise<File[]> {
    const maxResults = 5000;
    const query: GetFilesOptions = {prefix: `${tracker}/`, maxResults, autoPaginate: true, startOffset: ''};

    const files: File[][] = [];

    while (true) {
      try {
        const queriedFiles = (await tasksBucket.getFiles(query))[0] as unknown as File[];
        files.push(queriedFiles);
        if (queriedFiles.length === maxResults) {
          query.startOffset = queriedFiles[queriedFiles.length - 1].metadata.name + 'z';
        } else {
          break;
        }
      } catch (e) {
        break;
      }
    }

    return flatArrayList(files);
  }
}
