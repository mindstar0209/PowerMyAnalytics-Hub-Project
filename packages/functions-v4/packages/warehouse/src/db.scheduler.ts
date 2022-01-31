import {Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {FirebaseDatabase} from '@firebase/database-types';
import {File} from '@google-cloud/storage/build/src/file';

import {flatArrayList} from '@pma/functions/lib/src/utils/flat-array/flat-array';

export class DbScheduler extends Scheduler {
  schedule = null; // Database does not have a periodic schedule for new tasks

  constructor(rtdb: FirebaseDatabase) {
    super(rtdb, 'db');
  }

  async run(task: Task): Promise<Task[]> {


    return [];
  }

  async postRun(task: Task, tracker?: number | null): Promise<Task[]> {
    if (tracker === null) {
      console.log('Deleting files');
      const trackerFiles = await this.getTrackerFiles(task.query.tracker);
      await Promise.all(trackerFiles.map(f => f.delete().catch()));
    }

    return [];
  }

  private async getTrackerFiles(tracker: string, pageSize = 1000): Promise<File[]> {
    const query = {directory: tracker, maxResults: pageSize, autoPaginate: true, startOffset: ''};

    const files: File[][] = [];

    while (true) {
      try {
        const queriedFiles = (await Scheduler.tasksBucket.getFiles(query))[0];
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


// import {InitialTask, Task, TaskManager} from './tasker';
// import * as admin from 'firebase-admin';
// import {tasksBucket} from '../../firebase';
// import {CodedError, TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
// import {flatten} from '@pma/shared/utils/flatten/flatten';
// import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
// import {DataConnector} from '../../connectors/base/base.connector';
// import {DatabaseService} from '../../../../functions-v4/packages/database/src/sql-database.service';
// import {DateRange} from '@pma/shared/interfaces/date-range';
// import {mysqlDate} from '@pma/shared/utils/date/date';
// import {SystemLogEntry} from '../../../../functions-v4/packages/core/src/services/system-logs/system-logs.service';
// import {flatArrayList, mapGenerator} from '../../utils/flat-array/flat-array';
// import {organizationsService, sql} from '../../services';
//
// export class TaskerSQLDatabase implements TaskManager {
//
//
//
//
//   /**
//    * What should happen after a task is executed, to free the tasks lock, or insert to database
//    */

//
//   /**
//    * Run a single task
//    */
//   async run(task: Task): Promise<Task[]> {
//     const query: Task = task.query;
//     const tracker = query.tracker;
//     if (!tracker) {
//       throw new UnrecoverableError('Database task created, but no tracker supplied');
//     }
//
//     const runner = this.getRunner(query.type);
//     const table = query.type + '_' + query.subType;
//
//     const trackerFiles = await this.getTrackerFiles(tracker);
//     console.log('Files found', trackerFiles.length);
//     if (trackerFiles.length === 0) {
//       return [];
//     }
//
//     // Connect to custom database if refId is defined
//     let db: DatabaseService = sql;
//     if (task.refId) {
//       const organization = await organizationsService.organizationRef(task.refId).get();
//       const sqlDatabase = organization.get('sqlDatabase');
//       if (sqlDatabase) {
//         db = await DatabaseService.fromOrganizationSQL(sqlDatabase, task.refId);
//       }
//     }
//
//     const metadata: { start: string, end: string, size: string }[] = (await Promise.all(trackerFiles.map(f => f.getMetadata()))).map(m => ({
//       ...m[0].metadata,
//       size: m[0].size
//     }));
//
//     const deletionDateRange: DateRange = {
//       start: new Date(metadata.map(r => r.start).reduce((a, b) => a < b ? a : b, 'z')),
//       end: new Date(metadata.map(r => r.end).reduce((a, b) => a > b ? a : b, '')),
//     };
//
//     // Only delete if not forced otherwise
//     if (!runner.noOverride.has(query.subType)) {
//       try {
//         const where = runner.dateRangeInvariant.has(query.subType) ? undefined : `${runner.dateColumn} BETWEEN "${mysqlDate(deletionDateRange.start)}" AND "${mysqlDate(deletionDateRange.end)}"`;
//
//         await db.remove(table, flatten(query.query, true), where);
//       } catch (e) {
//         if (e.code === 'ER_OPTION_PREVENTS_STATEMENT') {
//           console.warn(e);
//           throw new TryAgainSoonError('Database is in read only mode');
//         }
//
//         if (e.code !== 'ER_NO_SUCH_TABLE') {
//           console.error('Could not clear the database');
//           throw e;
//         }
//       }
//     }
//
//     // Smart chunks based on file sizes
//     const filesChunks = [];
//     let chunk = [], chunkSize = 0;
//     const printChunk = () => console.log('Chunk', chunk.length, (chunkSize / 1000 / 1000).toFixed(2) + 'MB');
//     for (let i = 0; i < trackerFiles.length; i++) {
//       chunk.push(trackerFiles[i]);
//       chunkSize += Number(metadata[i].size);
//       if (chunkSize > 5 * 1000 * 1000) { // 5MB GZIP compressed (more like 100MB uncompressed)
//         filesChunks.push(chunk);
//         printChunk();
//         chunk = [];
//         chunkSize = 0;
//       }
//     }
//     if (chunk.length > 0) {
//       filesChunks.push(chunk);
//       printChunk();
//     }
//
//     // Iterate chunks, process and insert
//     for (const chunk of filesChunks) {
//       const data: any[] = Array.from(await this.getFilesData(chunk));
//       console.log('Got all files data', data.length);
//       await db.formatDataByTable(table, data); // Format data in place
//
//       try {
//         await db.insert(table, data);
//         console.log('Updated the database');
//       } catch (e) {
//         if (e.code === 'ER_DATA_TOO_LONG') {
//           const field = e.message.split('\'')[1];
//           const maxLength = data.map(d => String(d[field]).length).reduce((a, b) => Math.max(a, b), 0);
//           throw new CodedError(e.code, e.message + ' - Max length found - ' + maxLength);
//         }
//
//         console.error('Could not update the database');
//         throw e;
//       }
//     }
//
//     if (task.refId) {
//       await db.destroy();
//     }
//
//     return [];
//   }
//
//
//   private async getFilesData(files: File[]): Promise<Generator> {
//     const fileNames = files.map(({name}) => name);
//     console.log('File names', fileNames);
//
//     const filesText = await Promise.all(fileNames.map(async (name) => String(await tasksBucket.file(name).download())));
//
//     const filesJson = filesText.map(text => JSON.parse(text));
//     filesJson.forEach(json => {
//       if (!Array.isArray(json)) {
//         throw new UnrecoverableError('File must contain an array');
//       }
//     });
//
//     const data = flatArrayList(filesJson);
//
//     console.log('Contact search', data.find((d: any) => d.hs_object_id === '82752'));
//
//     data.forEach((datum: any) => {
//       if ('id' in datum) {
//         throw new UnrecoverableError('File can\'t contain `id`');
//       }
//     });
//
//     return mapGenerator(data, (d: Dictionary) => flatten(d));
//   }
//

// }
