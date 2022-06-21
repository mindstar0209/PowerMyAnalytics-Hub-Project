import {admin, functions} from '../firebase';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {currentTotalMemory} from '@pma/shared/utils/inspect/memory';
import {mysqlDate} from '@pma/shared/utils/date/date';
import {cloneDeep} from 'lodash';
import {v4 as uuid} from 'uuid';
import {Change, EventContext} from 'firebase-functions';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {SystemLogEntry, SystemLogsService} from '../services/system-logs/system-logs.service';
import {retryPromise} from '@pma/shared/utils/retry/retry';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
import {sql} from '../services';
import {DataSnapshot, FirebaseDatabase, Reference} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';
import {FirebaseFirestore} from '@firebase/firestore-types';

import {Bucket} from '@google-cloud/storage';
import {wait} from '@pma/shared/utils/wait/wait';

export interface Job {
  collection?: string;
  refId?: string;
  type: string;
  tracker?: string;

  query?: Dictionary;
  dates?: DateRange<string>;
}

export interface Task extends Job {
  jobId: string;
  time: number;

  state?: 'running' | 'failed' | 'done';
  tries?: number;

  async?: any;
  page?: any;

  failed?: number;
  errors?: string[];
  lastError?: string;
}

type TaskLike = Job | Task;

export class QueueEmptyError extends Error {
  constructor() {
    super('Queue is empty');
  }
}

export abstract class Scheduler {
  static FAILED_TOLERANCE = 3;

  schedule: string | null = '0 * * * *'; // Run every hour

  readonly ref: Reference = this.rtdb.ref().child('scheduler').child(this.path);
  readonly queueRef: Reference = this.ref.child('queue');
  readonly trackerRef: Reference = this.ref.child('tracker');
  readonly manageRef: Reference = this.ref.child('management');

  readonly bucket!: Bucket;

  protected constructor(
    public path: string,
    protected rtdb: FirebaseDatabase,
    protected firestore: FirebaseFirestore,
    private storage: FirebaseStorage | any
  ) {
    if ('bucket' in this.storage) {
      this.bucket = this.storage.bucket('tasks-data-production') as unknown as Bucket;
    }
  }

  // Can we currently run a given task?
  canRun(task: Task, management: Dictionary<number>): boolean {
    return true;
  }

  localPreRun(task: Task, management: Dictionary, isRunning = false): void {
    return;
  }

  // What should happen before a task is executed, to lock other tasks from getting in
  async preRun(task: Task): Promise<void> {
    return;
  }

  abstract run(task: Task, snapshot?: FirebaseFirestore.DocumentSnapshot): Promise<Task[]>;

  // What should happen after a task is executed, to free other tasks from getting in
  async postRun(task: Task, tracker?: number | null): Promise<Task[]> {
    // Delete the current task, and run the following additional tasks
    return [];
  }

  async periodicJobs(): Promise<Job[]> {
    return [];
  }

  protected memoryLog(name: string) {
    console.log('[Memory]', name, currentTotalMemory());
  }

  async getTaskEntity(task: Task): Promise<FirebaseFirestore.DocumentSnapshot | undefined> {
    if (!task.collection || !task.refId) {
      return undefined;
    }
    const snapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError("Reference for task doesn't exist");
    }
    return snapshot;
  }

  async wrapRun(task: Task, taskRef: Reference) {
    console.log('Running', task);

    const snapshot = await this.getTaskEntity(task);

    const dates = task.dates ?? {start: null, end: null};

    const startTime = Date.now();

    const log = await SystemLogsService.log('jobs_tasks', {
      jobId: task.jobId || null,
      date: mysqlDate(new Date(startTime)),
      type: task.type,
      start: dates.start,
      end: dates.end,
      page: JSON.stringify(task.page),
      async: JSON.stringify(task.async),
    });

    const updatePayload: Dictionary = {};

    this.memoryLog('Before "run"');
    try {
      const tasks = await this.run(task, snapshot);
      updatePayload.extraTasks = tasks.length;
      await this.createTasks(tasks);
      // TODO update tracker 1 down
      await taskRef.update({state: 'done'});
    } catch (e) {
      console.error(e);
      updatePayload.error = e.message;
      updatePayload.errorCount = (task.failed || 0) + 1;
      await taskRef.update({state: 'failed', lastError: e.message});
    }

    updatePayload.executionTime = (Date.now() - startTime) / 1000;
    await log.update(updatePayload);
  }

  async wrapFailed(task: Task, taskRef: Reference) {
    console.log('Failed', task);

    const counter = (task.failed || 0) + 1;
    if (counter >= Scheduler.FAILED_TOLERANCE) {
      await this.updateTaskJob(task, {
        finishDate: mysqlDate(new Date()),
        error: task.lastError || 'Unknown',
      });

      // Runs post-run, then deletes the failed task
      return taskRef.update({state: 'done', failed: counter});
    }

    const errors = task.errors || [];
    errors.unshift(task.lastError || '');

    return taskRef.update({
      state: null,
      lastError: null,
      time: null,
      errors,
      failed: counter,
    });
  }

  updateTaskJob(task: Task, update: Dictionary) {
    if (!task.jobId) {
      return;
    }
    const jobLogEntry = new SystemLogEntry(sql, 'jobs');
    jobLogEntry.insertId = task.jobId;
    return jobLogEntry.update(update);
  }

  async wrapPostRun(task: Task, taskRef: Reference) {
    console.log('Done', task);

    let tracker;
    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      const update = () =>
        trackerRef.transaction(value => {
          value--;
          tracker = !value || value <= 0 ? null : value;
          return tracker;
        });
      await retryPromise(update);
    }

    const tasks = await this.postRun(task, tracker);

    // If tracker is empty, and no more tasks are needed, the job is complete
    if (!tracker && tasks.length === 0) {
      await this.updateTaskJob(task, {finishDate: mysqlDate(new Date())});
    }
    await taskRef.remove();
    return this.createTasks(tasks);
  }

  async stateUpdate(change: Change<DataSnapshot>, context: EventContext) {
    const afterVal = change.after.val() as Task['state'];
    if (!afterVal) {
      return;
    }

    const taskRef = this.queueRef.child(context.params.taskId);
    const taskSnapshot = await taskRef.get();
    if (!taskSnapshot.exists) {
      throw new UnrecoverableError("Task doesn't exist");
    }
    const task = taskSnapshot.val();

    switch (afterVal) {
      case 'running':
        return this.wrapRun(task, taskRef);
      case 'failed':
        return this.wrapFailed(task, taskRef);
      case 'done':
        return this.wrapPostRun(task, taskRef);
      default:
        throw new Error('unknown state');
    }
  }

  /** Base implementation **/

  async addPeriodicJobs() {
    const tasks = await this.periodicJobs();
    return this.createTasks(tasks.filter(this.isValidTask.bind(this), true));
  }

  isValidTask(task: TaskLike) {
    // If a task object, by any chance have ANY `undefined` property, no tasks will be created for everyone.
    // TODO different implementation
    const isValid = Object.values(task.query || {}).every(v => v !== undefined);
    if (!isValid) {
      console.error('Invalid Task', task);
    }
    return isValid;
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
      console.log(chunks.length, 'chunks');
      await Promise.all(
        chunks.map(chunk => {
          const chunkTrackers: Dictionary<number> = {};
          chunk.forEach(t => (chunkTrackers[t] = trackers[t]));
          return this.trackerRef.update(chunkTrackers);
        })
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
          const trackerRef = this.trackerRef.child(k);
          const update = () => trackerRef.transaction(value => (value || 0) + v);
          return retryPromise(update);
        })
      );
    }
  }

  async chunkUpdate(ref: Reference, tasks: TaskLike[]) {
    for (const chunk of chunkArray(tasks, 100)) {
      const tasksChunk: {[key: string]: any} = {};
      chunk.forEach(task => (tasksChunk[uuid()] = Object.assign({time: Date.now()}, task)));
      await ref.update(tasksChunk);
    }
  }

  async createTasks(tasks: TaskLike[], isNewTasks = false, track = true) {
    // console.log('Creating', tasks.length, 'tasks');

    if (tasks.length === 0) {
      return 0;
    }

    // log new jobs if any
    const newJobs = tasks.filter(t => !('jobId' in t));
    await this.logNewJobs(newJobs);

    if (track) {
      await this.trackTasks(tasks, isNewTasks);
    }

    await this.chunkUpdate(this.queueRef, tasks);

    return tasks.length;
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
      const log = await SystemLogsService.log('jobs', jobs);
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

  async queueChanged(snapshot: DataSnapshot) {
    if (!snapshot.exists()) {
      throw new QueueEmptyError();
    }
    const tasks = Object.entries<Task>(snapshot.val());

    const managementSnapshot = await this.manageRef.get();
    const management = managementSnapshot.exists() ? managementSnapshot.val() : {};

    const update: Dictionary = {};

    const runningTasks = tasks.filter(([k, task]) => task.state === 'running');
    let runningTasksCount = runningTasks.length;

    // Handle running tasks and timeouts
    for (const [k, task] of runningTasks) {
      if (Date.now() - task.time > 10 * 60 * 1000) {
        console.log('Task', k, 'Timed out');
        update[`${k}/state`] = 'failed';
        update[`${k}/lastError`] = 'Timeout';

        runningTasksCount--;
      } else {
        this.localPreRun(task, management, true);
      }
    }

    for (const [k, task] of tasks) {
      if (runningTasksCount >= 100) {
        break;
      }

      if (task.state) {
        continue;
      }

      const canRun = this.canRun(task, management);
      if (canRun) {
        runningTasksCount++;
        this.localPreRun(task, management);
        await this.preRun(task);
        // Initiate task running
        update[`${k}/state`] = 'running';
        update[`${k}/time`] = Date.now();
      }
    }

    // Batch update all tasks to be running
    if (Object.keys(update).length > 0) {
      await this.queueRef.update(update);
    }
  }

  // THIS METHOD IS FOR DEBUGGING ONLY
  async runSync(task: Task, waitTime = 0): Promise<void> {
    let snapshot: FirebaseFirestore.DocumentSnapshot | undefined = undefined;
    if (task.collection && task.refId) {
      snapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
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

  async manageQueue() {
    let lock = false; // Lock to prevent simultaneous updates when queue changes
    try {
      await this.queueRef.on('value', async snapshot => {
        if (lock) {
          return;
        }
        lock = true;
        await this.queueChanged(snapshot as any);
        lock = false;
      });
    } catch (e) {
      if (!(e instanceof QueueEmptyError)) {
        throw e;
      }
    }
  }

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '4GB',
      maxInstances: 150,
    };

    const queuePath = this.queueRef.ref.toString().split('.com')[1];

    const exportedFunctions: Dictionary = {
      manageQueue: functions.runWith({maxInstances: 1}).pubsub.schedule('* * * * *').onRun(this.manageQueue.bind(this)),
      stateUpdate: functions
        .runWith(opts)
        .database.ref(queuePath + '/{taskId}/state')
        .onWrite(this.stateUpdate.bind(this)),
    };

    if (this.schedule !== null) {
      exportedFunctions.periodicJobs = functions
        .runWith(opts)
        .pubsub.schedule(this.schedule)
        .onRun(this.addPeriodicJobs.bind(this));
    }

    return exportedFunctions;
  }
}
