import {DbTaskParams, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {FirebaseDatabase} from '@firebase/database-types';
import {Bucket, File, Storage} from '@google-cloud/storage';
import {CodedError, TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {flatArrayList, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {DatabaseService, DB_RETRY_ERRORS} from '@pma-functions/database/src/database.service';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime, mysqlDate} from '@pma/shared/utils/date/date';
import {sql} from '@pma-functions/core/src/services';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import {VALID_MEMORY_OPTIONS} from 'firebase-functions';
import {pipeline} from 'stream';
import {streamHash, streamStringify} from '@pma-functions/utils-stream/src/stream';
import {promisify} from 'node:util';

const blueBird = require('bluebird');

interface FileMetadata {
  start: string;
  end: string;
  size: string;
}

export class DbScheduler extends Scheduler {
  schedule = null; // Database does not have a periodic schedule for new tasks
  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '2GB';

  // The database can't really handle too many big concurrent transactions
  // This number should be as low as possible while also not stuffing the queue (20 chokes the queue)
  // https://console.cloud.google.com/cloudtasks/queue/us-central1/db-tasks/tasks?project=power-my-analytics
  maxConcurrentDispatches = 50;

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    super('db', rtdb, firestore, storage);
  }

  async getDatabase(task: Task): Promise<DatabaseService> {
    // Connect to custom database if refId is defined
    if (task.refId) {
      const organizationDatabase = await DatabaseService.getOrganizationDatabase(task.refId);
      if (organizationDatabase) {
        return organizationDatabase;
      }
    }
    return sql;
  }

  async getFilesMetadata(files: File[]): Promise<FileMetadata[]> {
    return blueBird.map(
      files,
      async (f: File) => {
        const [metadata] = await f.getMetadata();
        return {
          ...metadata.metadata,
          size: metadata.size,
        } as FileMetadata;
      },
      {concurrency: 2500},
    );
  }

  async canRun(task: Task): Promise<boolean> {
    const params = task.query?.params as DbTaskParams;
    if (params.table.startsWith('hubspot')) {
      // This check is only for hubspot to avoid deploying it for all connectors at once
      const db = await this.getDatabase(task);
      const usage = await db.query(`SHOW OPEN TABLES WHERE \`In_use\` > 0 AND \`Table\`="${params.table}"`);
      if (usage.length > 0) {
        console.log(`Table is locked with ${usage[0].In_use} connections`);
        return false;
      }
    }

    return true;
  }

  async deleteExistingData(
    db: DatabaseService,
    params: DbTaskParams,
    metadata: FileMetadata[],
    query: Dictionary,
  ): Promise<void> {
    const deletionDateRange: DateRange = {
      start: new Date(metadata.map(r => r.start).reduce((a, b) => (a < b ? a : b), 'z')),
      end: new Date(metadata.map(r => r.end).reduce((a, b) => (a > b ? a : b), '')),
    };
    try {
      const where =
        params.override === 'all'
          ? undefined
          : `${params.dateColumn} BETWEEN "${mysqlDate(deletionDateRange.start)}" AND "${mysqlDate(
            deletionDateRange.end,
          )}"`;

      await db.remove(params.table, flatten(query, true), where);
    } catch (e) {
      if (e.code === 'ER_OPTION_PREVENTS_STATEMENT') {
        console.warn(e);
        throw new TryAgainSoonError('Database is in read only mode');
      }

      if (DB_RETRY_ERRORS.has(e.code)) {
        console.warn(e);
        throw new TryAgainSoonError(e.code);
      }

      if (e.code !== 'ER_NO_SUCH_TABLE') {
        console.error('Could not clear the database');
        throw e;
      }
    }
  }

  async replaceData(db: DatabaseService, table: string, data: Dictionary[], refId: string | undefined) {
    await db.formatDataByTable(table, data, refId); // Format data in place

    try {
      await db.insert(table, data);
      memoryLog('Updated the database');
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

  *chunkFilesData(files: File[], metadata: FileMetadata[]): Generator<File[]> {
    // Smart chunks based on file sizes
    let chunk = [],
      chunkSize = 0;
    const printChunk = () => console.log('Chunk', chunk.length, (chunkSize / 1000 / 1000).toFixed(2) + 'MB');
    for (let i = 0; i < files.length; i++) {
      chunk.push(files[i]);
      chunkSize += Number(metadata[i].size);
      if (chunkSize > 2 * 1000 * 1000) {
        // 2MB GZIP compressed (more like 20MB uncompressed)
        yield chunk;
        printChunk();
        chunk = [];
        chunkSize = 0;
      }
    }
    if (chunk.length > 0) {
      yield chunk;
      printChunk();
    }
  }

  async run(task: Task): Promise<Task[]> {
    const dataTask = task.query as Task;
    const tracker = dataTask.tracker;
    if (!tracker) {
      throw new UnrecoverableError('Database task created, but no tracker supplied');
    }

    const params = task.query?.params as DbTaskParams;
    if (!params) {
      throw new UnrecoverableError('Database task created, but no params supplied');
    }

    const trackerFiles = await this.getTrackerFiles(tracker);
    console.log('Files found', trackerFiles.length);
    if (trackerFiles.length === 0) {
      return [];
    }

    const filesMetadata = await this.getFilesMetadata(trackerFiles);

    const db = await this.getDatabase(task);

    if (params.override !== 'none') {
      await this.deleteExistingData(db, params, filesMetadata, dataTask.query || {});
    }

    const chunks = this.chunkFilesData(trackerFiles, filesMetadata);
    for (const chunk of chunks) {
      const filesText = await this.downloadFiles(chunk);
      const data: any[] = Array.from(await this.getFilesData(filesText));
      console.log('Got all files data', data.length);
      await this.replaceData(db, params.table, data, task.refId ?? task.query?.refId);
    }

    if (task.refId) {
      await db.destroy();
    }

    return [];
  }

  async postRun(task: Task, tracker?: number | null): Promise<Task[]> {
    const trackerPath = task.query?.tracker;
    if (tracker === null && trackerPath) {
      console.log('Deleting files');
      const trackerFiles = await this.getTrackerFiles(trackerPath);
      await blueBird.map(trackerFiles, (f: File) => f.delete().catch(), {concurrency: 2500});
    }

    return [];
  }

  async downloadFiles(files: File[]): Promise<string[]> {
    const fileNames = files.map(({name}) => name);
    console.log('File names', fileNames);

    return blueBird.map(fileNames, async (name: string) => String(await this.bucket.file(name).download()), {
      concurrency: 2500,
    });
  }

  getFilesData(filesText: string[]): Generator {
    const filesJson = filesText.map(text => JSON.parse(text));
    filesJson.forEach(json => {
      if (!Array.isArray(json)) {
        throw new UnrecoverableError('File must contain an array');
      }
    });

    const data = flatArrayList(filesJson);
    data.forEach((datum: any) => {
      if ('id' in datum) {
        throw new UnrecoverableError('File can\'t contain `id`');
      }
    });

    return mapGenerator(data, (d: Dictionary) => flatten(d));
  }

  async getTrackerFiles(directory: string, pageSize = 5000): Promise<File[]> {
    const query = {prefix: `${directory}/`, maxResults: pageSize, autoPaginate: true, startOffset: ''};

    const files: File[][] = [];

    while (true) {
      try {
        const queriedFiles = (await this.bucket.getFiles(query))[0];
        files.push(queriedFiles);
        if (queriedFiles.length === pageSize) {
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

// create db task util
export function dbTask(t: Task, orgId?: string) {
  const dbT: Partial<Task> = {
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
}

export function chunkDateRange(chunk: Dictionary[], params: DbTaskParams): DateRange {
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

export async function chunkId(chunk: Dictionary[], groupKeys?: string[]): Promise<string> {
  let data = chunk;
  if (groupKeys) {
    data = groupKeys.map(k => chunk.map(c => c[k]));
  }
  return streamHash(streamStringify(data));
}

export async function saveToFile(report: DataResponse, task: Task, bucket: Bucket, chunkGroupKeys?: string[]) {
  // Is the report a complex one, creating multiple tables?
  const isIterableData = report.isIterable();
  const reportData: Dictionary<any[]> = isIterableData ? {'': report.data} : report.data;

  for (const [type, data] of Object.entries(reportData)) {
    const now = new Date();

    memoryLog('Saving data to file');
    const chunks = chunkArrayIterator(data, 10000);
    for await (const fullChunk of chunks) {
      memoryLog('Got chunk', fullChunk.length);

      let subTypes = [type];
      if (isIterableData) {
        const childTables = task.params!.childTables ?? [];
        if (childTables.length) {
          subTypes = childTables;
        }
      }

      for (const subType of subTypes) {
        console.log('subType', subType);
        const chunkBasePath = subType === '' ? task.tracker : task.tracker + '/' + subType;
        let chunk = isIterableData && subType !== '' ? fullChunk.map(d => d[subType]) : fullChunk;
        chunk = chunk.filter(Boolean); // remove empty child table rows

        // Get chunk date range for metadata
        const currentChunkDateRange: DateRange = chunkDateRange(chunk, task.params!);
        console.log('currentChunkDateRange', currentChunkDateRange);

        const chunkStr = JSON.stringify(chunk);
        const metadata: Dictionary<string|number> = {
          start: currentChunkDateRange.start.toISOString(),
          end: currentChunkDateRange.end.toISOString(),
          realSize: chunkStr.length, // Real size of the data, before GZIP
        };

        if (chunk.length > 0) {
          // Save data to file
          memoryLog('Saving chunk');
          const currentChunkId = await chunkId(chunk, chunkGroupKeys);

          // Add query parameters and dataFreshness date
          chunk.forEach(d => Object.assign(d, task.query, {dataFreshness: now}));

          const file = bucket.file(`${chunkBasePath}/${currentChunkId}.json`);
          console.log(file.name);
          await promisify(pipeline)(
            streamStringify(chunk),
            file.createWriteStream({gzip: true, metadata: {metadata}})
          );
        }
      }
    }
  }
}
