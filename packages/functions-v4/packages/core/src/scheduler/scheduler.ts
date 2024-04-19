import {TryAgainSoonError, TryAgainSoonResetAuxiliaryError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import {mysqlDate, toShortISO} from '@pma/shared/utils/date/date';
import {cloneDeep} from 'lodash';
import * as functions from 'firebase-functions';
import {MAX_TIMEOUT_SECONDS, VALID_MEMORY_OPTIONS} from 'firebase-functions';
import {Dictionary, TypedDictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {SystemLogEntry, SystemLogsService} from '../services/system-logs/system-logs.service';
import {retryPromise} from '@pma/shared/utils/retry/retry';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
import {sql} from '../services';
import {FirebaseDatabase, Reference} from '@firebase/database-types';
import {DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Bucket, Storage} from '@google-cloud/storage';
import {wait} from '@pma/shared/utils/wait/wait';
import * as admin from 'firebase-admin';
import {getFunctions} from 'firebase-admin/functions';
const blueBird = require('bluebird');

// firebase gen2 functions
import {MemoryOption} from 'firebase-functions/v2/options';
const {onSchedule} = require('firebase-functions/v2/scheduler');

export interface DbTaskParams {
  table: string;
  override: 'all' | 'dates' | 'none';
  dateColumn: string;
  childTables?: string[];
}

export interface Job {
  collection?: string;
  refId?: string;
  type: string;
  tracker?: string;
  queue?: string; // Specify queue to run task in, optional!

  query?: Dictionary;
  dates?: DateRange<string>;

  params?: DbTaskParams;
}

export interface Task extends Job {
  jobId: string;
  time: number;
  scheduleDelaySeconds?: number;

  async?: any;
  page?: any;
  predecessorId?: string | number;

  resets?: number;
  failed?: number;
  errors?: string[]; // TODO: get this from Google Cloud Tasks https://github.com/firebase/firebase-functions/pull/1423
}

export type TaskLike = Job | Task;

export abstract class Scheduler {
  static FAILED_TOLERANCE = 3;
  static RESET_TOLERANCE = 3;
  static RETRY_TOLERANCE = 50;

  schedule: string | null = '0 * * * *'; // Run every hour

  // Prefer as little memory as possible!
  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '2GB';
  gen2Memory: MemoryOption = '2GiB';

  // Scheduler rate limits
  maxConcurrentDispatches = 200; // Defaults to 1000
  maxDispatchesPerSecond = 100; // Defaults to 500

  protected secrets: string[] = [];

  readonly ref: Reference = this.rtdb.ref().child('scheduler');
  readonly instanceRef: Reference = this.ref.child(this.path);
  readonly manageRef: Reference = this.instanceRef.child('management');

  bucket!: Bucket;

  protected constructor(
    public path: string,
    protected rtdb: FirebaseDatabase,
    protected firestore: FirebaseFirestore,
    protected storage: Storage,
  ) {
    // Necessary due to storage not being recognized on deployment time, but is on production
    if ('bucket' in this.storage) {
      this.bucket = this.storage.bucket('tasks-data-production') as unknown as Bucket;
    }
  }

  // Can we currently run a given task?
  async canRun(task: Task, manageRef: admin.database.Reference): Promise<boolean> {
    return true;
  }

  // What should happen before a task is executed, to lock other tasks from getting in
  async preRun(task: Task): Promise<void> {
    return;
  }

  abstract run(task: Task, snapshot?: DocumentSnapshot<any>): Promise<Task[]>;

  // What should happen after a task is executed, to free other tasks from getting in
  async postRun(task: Task, tracker?: number | null, manageRef?: admin.database.Reference): Promise<Task[]> {
    // Delete the current task, and run the following additional tasks
    return [];
  }

  async periodicJobs(): Promise<Job[]> {
    return [];
  }

  async getTaskEntity(task: Task): Promise<DocumentSnapshot | undefined> {
    if (!task.collection || !task.refId) {
      return undefined;
    }
    const snapshot = await this.firestore.collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }
    return snapshot;
  }

  private trackTasksPredecessor(tasks: Task[], taskId?: string | number): void {
    if (taskId) {
      for (const task of tasks) {
        task.predecessorId = taskId;
      }
    }
  }

  // TODO taskExecutionCount does not exist, created a bug: https://github.com/firebase/firebase-functions/issues/1340
  async wrapRun(task: Task, taskExecutionCount = 0) {
    console.log('Running', task);

    // Pre run checks
    const canRun = await this.canRun(task, this.manageRef);
    if (!canRun) {
      console.log('Cannot run', task);
      console.log('before scheduler task.jobId', task.jobId);
      task.scheduleDelaySeconds = task.scheduleDelaySeconds || 60;
      await this.createTasks([task], false, false); // Create future tasks
      return;
    }
    task.scheduleDelaySeconds = 0;
    await this.preRun(task);

    // Log task info
    const dates = task.dates ?? {start: null, end: null};
    const startTime = Date.now();
    const auxiliary: Dictionary = {}; // Preserve v3 auxiliary field
    if (task.page) {
      auxiliary.page = task.page;
    }
    if (task.async) {
      auxiliary.async = task.async;
    }
    if (task.predecessorId) {
      auxiliary.predecessorId = task.predecessorId;
    }

    let trackerValue: number | null = null;
    if (task.tracker) {
      const trackerRef = this.ref.child(task.tracker);
      const snapshot = await trackerRef.get();
      trackerValue = snapshot.val();
    }

    const log = await SystemLogsService.log('jobs_tasks', {
      jobId: task.jobId || null,
      date: mysqlDate(new Date(startTime)),
      type: task.type,
      start: dates.start ? toShortISO(dates.start) : undefined,
      end: dates.end ? toShortISO(dates.end) : undefined,
      auxiliary: JSON.stringify(auxiliary),
      trackerValue: typeof trackerValue === 'number' ? trackerValue : null,
    });

    const snapshot = await this.getTaskEntity(task);

    const updatePayload: Dictionary = {};
    let rethrow = null;

    memoryLog('Before "run"');
    try {
      const tasks = await this.run(task, snapshot);
      updatePayload.extraTasks = tasks.length;
      this.trackTasksPredecessor(tasks, log.insertId);
      await this.createTasks(tasks); // Create future tasks

      const postRunTasks = await this.successPostRun(task, this.manageRef); // Post run, check additional tasks
      this.trackTasksPredecessor(postRunTasks, log.insertId);
      await this.createTasks(postRunTasks); // Create post run tasks
    } catch (e) {
      console.error(e);

      updatePayload.error = e.message;

      if (e instanceof TryAgainSoonError) {
        // only TryAgainSoonError is using the queue retry mechanism, others are handled by the scheduler
        rethrow = e;
      } else {
        let isLastExecution = false;

        if (e instanceof TryAgainSoonResetAuxiliaryError) {
          // Update the job before re-queueing
          task.resets = (task.resets || 0) + 1;
          if (task.resets < Scheduler.RESET_TOLERANCE) {
            delete task.async;
            delete task.page;
            delete task.failed;
          } else {
            isLastExecution = true;
          }
        } else {
          // Other errors
          const errorCount = (task.failed || 0) + 1;
          updatePayload.errorCount = errorCount;

          if (errorCount < Scheduler.FAILED_TOLERANCE) {
            // Update the job before re-queueing
            task.failed = errorCount;
          } else {
            isLastExecution = true;
          }
        }

        if (e.permanent || e.status === 400 || e.status === 401 || e.status === 403) {
          // httpErrors permanent errors
          isLastExecution = true;
        }

        // Update the job with the error, if it is the last execution
        if (isLastExecution) {
          await this.updateTaskJob(task, {
            finishDate: mysqlDate(new Date()),
            status: 'failed',
            error: e.message || 'Unknown',
          });
        } else {
          // Re-queue the task
          await this.createTasks([task]);
        }
      }

      await this.failurePostRun(task, this.manageRef); // Post run
    }

    // Warning: Do not add code that throw errors after this point, as it will not be caught by the try/catch block (for example, with pagination task, next page task already created, then with the error, the task will re-try and create the next page task again)

    updatePayload.executionTime = (Date.now() - startTime) / 1000;
    await log.update(updatePayload);

    if (rethrow) {
      throw rethrow;
    }
  }

  functionsErrorCode(code: string): functions.https.FunctionsErrorCode {
    // Partial mapping, missing functions error codes: "cancelled" | "unknown" | "deadline-exceeded" | "already-exists" | "aborted" | "out-of-range" | "data-loss"
    const functionsErrorCodeMap: TypedDictionary<string, functions.https.FunctionsErrorCode> = {
      '200': 'ok',
      '400': 'invalid-argument',
      '401': 'unauthenticated',
      '403': 'permission-denied',
      '404': 'not-found',
      '412': 'failed-precondition',
      '429': 'resource-exhausted',
      '500': 'internal',
      '501': 'unimplemented',
      '503': 'unavailable',
    };

    return functionsErrorCodeMap[code] || 'unknown';
  }

  async wrapRunCloudTasks(task: Task, taskExecutionCount = 0) {
    try {
      await this.wrapRun(task, taskExecutionCount);
    } catch (e) {
      throw new functions.https.HttpsError(this.functionsErrorCode(e.code), e.message);
    }
  }

  updateTaskJob(task: Task, update: Dictionary) {
    if (!task.jobId) {
      return;
    }
    const jobLogEntry = new SystemLogEntry(sql, 'jobs');
    jobLogEntry.insertId = task.jobId;
    return jobLogEntry.update(update);
  }

  async successPostRun(task: Task, manageRef: admin.database.Reference) {
    console.log('Done', task);

    let tracker;
    if (task.tracker) {
      const trackerRef = this.ref.child(task.tracker);
      let currentTracker;
      const update = () =>
        trackerRef.transaction(value => {
          currentTracker = value;
          value--;
          tracker = !value || value <= 0 ? null : value;
          return tracker;
        });
      await retryPromise(update);
      console.log('Current Tracker', currentTracker);
      console.log('New Tracker', tracker);
    }

    const tasks = await this.postRun(task, tracker, manageRef);

    // If tracker is empty, and no more tasks are needed, the job is complete
    if (!tracker && tasks.length === 0) {
      await this.updateTaskJob(task, {
        finishDate: mysqlDate(new Date()),
        status: 'succeeded',
      });
    }

    return tasks;
  }

  async failurePostRun(task: Task, manageRef: admin.database.Reference) {
    let tracker;
    if (task.tracker) {
      // should get tracker but not update it
      const snapshot = await this.ref.child(task.tracker).get();
      tracker = snapshot.val();
    }

    await this.postRun(task, tracker, manageRef);
  }

  /** Base implementation **/

  async addPeriodicJobs() {
    const tasks = await this.periodicJobs();
    return this.createTasks(tasks, true);
  }

  async trackTasks(tasks: TaskLike[], isNewTasks: boolean) {
    if (isNewTasks) {
      const trackers: Dictionary<number> = {};
      tasks.forEach(t => {
        if (t.tracker) {
          trackers[t.tracker] = (trackers[t.tracker] || 0) + 1;
        }
      });

      const chunks = chunkArray(Object.keys(trackers), 5000);
      console.log('Updating', chunks.length, 'tracker chunks');
      await Promise.all(
        chunks.map(chunk => {
          const chunkTrackers: Dictionary<number> = {};
          chunk.forEach(t => (chunkTrackers[t] = trackers[t]));
          return this.ref.update(chunkTrackers);
        }),
      );
    } else {
      const toUpdate: Dictionary<number> = {};
      tasks.forEach(task => {
        if (task.tracker) {
          toUpdate[task.tracker] = (toUpdate[task.tracker] || 0) + 1;
        }
      });

      await Promise.all(
        Object.entries(toUpdate).map(async ([k, v]) => {
          const trackerRef = this.ref.child(k);
          await trackerRef.set(admin.database.ServerValue.increment(v));
        })
      );
    }
  }

  async enqueueTasks(tasks: TaskLike[]) {
    memoryLog('Enqueueing tasks', tasks.length);
    const queue = (name: string) => getFunctions().taskQueue(`${name}-tasks`);

    let succeeded = 0;
    await blueBird.map(
      tasks,
      async (t: any) => {
        const queuePath = t.queue ?? this.path;
        const enqueue = () => queue(queuePath).enqueue(t, {scheduleDelaySeconds: t.scheduleDelaySeconds || 0});
        await enqueue()
          .catch(enqueue)
          .catch(enqueue) // try to enqueue 3 times
          .then(() => succeeded++)
          .catch(e => console.error('Task enqueue error', e));

        if (succeeded % 1000 === 0) {
          memoryLog('Enqueued', succeeded, 'tasks out of', tasks.length);
        }
      },
      {concurrency: 1000},
    ); // connect EMFILE error, limit open sockets

    return succeeded;
  }

  async createTasks(tasks: TaskLike[], isNewTasks = false, track = true) {
    memoryLog('Creating', tasks.length, 'tasks');

    if (tasks.length === 0) {
      return 0;
    }

    // log new jobs if any
    const newJobs = tasks.filter(t => !('jobId' in t));
    await this.logNewJobs(newJobs);

    if (track) {
      await this.trackTasks(tasks, isNewTasks);
    }

    return this.enqueueTasks(tasks);
  }

  async logNewJobs(jobs: Job[]) {
    // Make all jobs with the same tracker the same jobId
    const newTrackers: Dictionary<Job[]> = {};
    const noTrackers: Job[] = [];
    for (const task of jobs) {
      const tracker = task.tracker;
      if (tracker) {
        if (!(tracker in newTrackers)) {
          newTrackers[tracker] = [];
        }
        newTrackers[tracker].push(task);
      } else {
        noTrackers.push(task);
      }
    }

    // Make tasks ready for insert
    const jobsToCreate: Job[] = Array.from(noTrackers);
    const trackerTasks: Job[][] = Object.values(newTrackers) as any;
    for (const tasks of trackerTasks) {
      const task = cloneDeep(tasks[0]);
      if ('dates' in task) {
        // @ts-ignore TODO
        task.dates.start = tasks.map(t => t.dates.start).sort()[0];
        // @ts-ignore TODO
        task.dates.end = tasks.map(t => t.dates.end).sort()[tasks.length - 1];
      }
      jobsToCreate.push(task);
    }

    // Actually create the jobs
    if (jobsToCreate.length > 0) {
      const now = mysqlDate(new Date());
      const jobs = jobsToCreate.map(t => ({
        date: now,
        collection: t.collection || null,
        refId: t.refId,
        start: 'dates' in t ? t.dates?.start : null,
        end: 'dates' in t ? t.dates?.end : null,
        type: this.path,
        subType: t.type,
        query: 'query' in t ? JSON.stringify(t.query) : null,
        tracker: t.tracker,
      }));
      const log = await SystemLogsService.log('jobs', jobs, 3 * 60000);
      let insertId = log.insertId as number;
      // First add jobId to noTrackers tasks
      for (const task of noTrackers) {
        (task as any).jobId = insertId ? insertId++ : 0;
      }
      for (const tasks of trackerTasks) {
        const jobId = insertId ? insertId++ : 0;
        for (const task of tasks) {
          (task as any).jobId = jobId;
        }
      }
    }
  }

  // THIS METHOD IS FOR DEBUGGING ONLY
  async runSync(task: Task, waitTime = 0): Promise<void> {
    let snapshot: DocumentSnapshot | undefined = undefined;
    if (task.collection && task.refId) {
      snapshot = await this.firestore.collection(task.collection).doc(task.refId).get();
    }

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

  exports() {
    const exportedFunctions: Dictionary = {
      tasks: functions
        .runWith({
          secrets: this.secrets,
          timeoutSeconds: MAX_TIMEOUT_SECONDS,
          memory: this.memory,
        })
        .tasks.taskQueue({
          retryConfig: {
            maxAttempts: Scheduler.RETRY_TOLERANCE,
            minBackoffSeconds: 60,
          },
          rateLimits: {
            maxConcurrentDispatches: this.maxConcurrentDispatches,
            maxDispatchesPerSecond: this.maxDispatchesPerSecond,
          },
        })
        .onDispatch(task => this.wrapRunCloudTasks(task)),
    };

    if (this.schedule !== null) {
      // v2 function name(s) can only contain lower case letters, numbers, hyphens, and not exceed 62 characters in length
      exportedFunctions.schedule = onSchedule(
        {
          timeoutSeconds: 3600, // 1 hour
          memory: this.gen2Memory,
          maxInstances: 1,
          schedule: this.schedule,
          timeZone: 'UTC',
        },
        this.addPeriodicJobs.bind(this),
      );
    }

    return exportedFunctions;
  }
}
