import {admin} from '../../../firebase';
import {wait} from '../../../../shared/utils/wait/wait';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dateRangeToStringRange, dayTime} from '../../../../shared/utils/date/date';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import * as functions from 'firebase-functions';
import * as md5 from 'js-md5';
import * as express from 'express';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ServerError, TryAgainSoonError, TryAgainSoonResetAuxiliaryError, UnrecoverableError} from '../../utils/errors/errors';
import {EventContext} from 'firebase-functions/lib/cloud-functions';
import {DataSnapshot} from 'firebase-functions/lib/providers/database';
import {LogsService} from '../../services/logs/logs.service';
import {errorMiddleware} from '../../http/middlewares/error.middleware';


export class TaskerLock {
  ref: admin.database.Reference = admin.database().ref().child('tasks').child('lock');

  memoryLocked = false;

  lock() {
    if (this.memoryLocked) {
      throw new Error('Lock exists');
    }
    this.memoryLocked = true;

    return new Promise(async (resolve, reject) => {
      await this.ref.transaction((lock) => {
        if (lock && Date.now() - new Date(lock).getTime() < 5 * 60 * 1000) {
          this.memoryLocked = false;
          reject(new Error('Lock exists'));
          return; // Abort transaction
        }
        return new Date().toISOString();
      });
      resolve();
    });
  }

  unlock() {
    this.memoryLocked = false;
    return this.ref.remove();
  }
}


export interface InitialTask<D = Date> {
  refId?: string;
  collection?: string;
  type: string;
  subType?: string;
  dates: DateRange<D>;
  priority: boolean;
  waitTime?: number;
  query?: any;
  tracker?: string;
}

export interface Task extends InitialTask<string> {
  refId: string;
  collection: string;
  subType: string;
  auxiliary?: {
    async?: any;
    page?: any;
    delete?: boolean;
  };
  dates: DateRange<string>;
  failed?: number;
  tries?: number;
  time: number;
  errors?: string[];
  taskId?: string;
}

export interface TaskManager {
  type: string;

  canRun(task: Task, managerRef: admin.database.Reference): Promise<boolean>;

  preRun(task: Task, managerRef: admin.database.Reference): Promise<void>;

  run(task: Task): Promise<Task[]>;

  postRun(task: Task, managerRef: admin.database.Reference, tracker?: number): Promise<InitialTask<any>[]>;

  getTasks(timeOffset: number | null, days?: number, from?: Date, subType?: string, isUsage?: boolean): Promise<InitialTask[]>;
}

export class Tasker {
  lock: TaskerLock = new TaskerLock();

  private readonly splitTaskErrors = new Set(['Timeout', 'Maximum call stack size exceeded']);

  readonly tasksRef: admin.database.Reference = admin.database().ref().child('tasks');

  readonly counterRef: admin.database.Reference = this.tasksRef.child('counter');
  readonly trackerRef: admin.database.Reference = this.tasksRef.child('tracker');
  readonly manageRef: admin.database.Reference = this.tasksRef.child('management');
  readonly failedRef: admin.database.Reference = this.tasksRef.child('failed');
  readonly unrecoverableRef: admin.database.Reference = this.tasksRef.child('unrecoverable');
  readonly queueRef: admin.database.Reference = this.tasksRef.child('queue');
  readonly runRef: admin.database.Reference = this.tasksRef.child('run');

  private runnersByType: Dictionary<TaskManager> = {};

  constructor(private runners: TaskManager[]) {
    this.runners.forEach(runner => {
      this.runnersByType[runner.type] = runner
    });
  }

  private async addRunsFromQueue(limit = 50) {
    // Lock this function from happening if lock doesn't exist
    try {
      await this.lock.lock();
    } catch (e) {
      console.log('Lock is already set');
      return;
    }

    // Check how many are currently running
    const runSnapshot = await this.runRef.once('value');
    const runCurrentAmount = limit - (runSnapshot.exists() ? Object.keys(runSnapshot.val()).length : 0);
    if (runCurrentAmount <= limit / 10) { // Create tasks 10% at a time
      return this.lock.unlock();
    }

    // Make sure queue isn't empty
    const queueSnapshot = await this.queueRef.limitToFirst(runCurrentAmount).once('value'); // Get up to `limit` tasks
    if (!queueSnapshot.exists()) {
      await this.addRunsFromFailed();
      return this.lock.unlock();
    }

    const queue = queueSnapshot.val();

    const counterSnapshot = await this.counterRef.once('value');
    const counter = counterSnapshot.exists() ? counterSnapshot.val() : {};

    const tasks: { [key: string]: any } = {};
    const promises = [];
    Object.keys(queue).forEach(tId => {
      const task = queue[tId];
      if (!(task.type in counter)) {
        counter[task.type] = {}
      }
      if (!(task.subType in counter[task.type])) {
        counter[task.type][task.subType] = 0
      }
      counter[task.type][task.subType] += 1;

      tasks[tId] = task;

      // If task is asynchronous, wait before polling
      const waitTime = 'auxiliary' in task && 'async' in task.auxiliary ? task.waitTime : 0;

      promises.push(wait(waitTime).then(() => {
        tasks[tId].time = Date.now(); // Update time to now, so we can track how long it was sitting in run (timeouts)

        return Promise.all([
          this.queueRef.child(tId).remove(),
          this.runRef.child(tId).set(task)
        ])
      }));
    });
    promises.push(this.counterRef.set(counter));
    await Promise.all(promises);

    return this.lock.unlock();
  }

  async onQueueCreate() {
    // Only create tasks if nothing is currently running
    const runSnapshot = await this.runRef.limitToFirst(1).once('value');
    if (runSnapshot.exists()) {
      return;
    }

    return this.addRunsFromQueue();
  }

  async addRunsFromFailed(resetFailed = false) {
    const failedSnapshot = await this.failedRef.once('value');
    if (!failedSnapshot.exists()) {
      return Promise.resolve();
    }

    const failed: Dictionary<Task> = failedSnapshot.val();
    const tasks: Task[] = [];
    const promises: Promise<any>[] = [];
    Object.keys(failed)
      .map((k): { k: string, v: Task } => ({k, v: {...failed[k], failed: resetFailed ? 0 : failed[k].failed}}))
      .filter(({v}) => !v.failed || v.failed < 3)
      .forEach(({k, v}) => {
        console.log('FailedCounter', v.failed);

        const [lastError] = v.errors || ['NONE'];

        // If failure is of time-limit nature, split into 2 tasks
        if (this.splitTaskErrors.has(lastError) && canSplitDateRange(v.dates)) {
          const dateRanges = equallySplitDateRange(v.dates);
          console.log('Failed because of timeout. Trying to split into two tasks', dateRanges);

          dateRanges.forEach((dates: DateRange) => tasks.push({...v, dates: dateRangeToStringRange(dates)}));

          if (v.tracker) {
            const trackerRef = this.trackerRef.child(v.tracker);
            promises.push(trackerRef.transaction(value => value + dateRanges.length - 1));
          }
        } else {
          tasks.push(v);
        }

        promises.push(this.failedRef.child(k).remove());
      });

    console.log('Waiting to remove all failed tasks');
    await Promise.all(promises);
    console.log('Waiting to create all new tasks');
    return this.create(tasks, false, false);
  }

  private getRunner(type: string): TaskManager {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.runnersByType[type];
  }

  async execTask(taskId: string, task: Task) {
    const runner: TaskManager = this.getRunner(task.type);

    // Pre task
    await runner.preRun(task, this.manageRef.child(task.type));

    const extraTasks: Task[] = await runner.run(task);
    if (extraTasks.length > 0) {
      extraTasks.filter(t => t.taskId).forEach(t => delete t.taskId);
      // Async tasks for the first time should go to end of queue
      const isPreviousAsync = task.auxiliary && task.auxiliary.async;
      const isNextAsync = extraTasks[0].auxiliary && extraTasks[0].auxiliary.async;

      const newTaskPrefix = (!isPreviousAsync && isNextAsync) ? 'zzzz-' : '';
      extraTasks[0].taskId = newTaskPrefix + taskId;

      // Creating additional tasks
      await this.create(extraTasks);
    }

    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      await trackerRef.transaction(value => Math.max((value || 0) - 1, 0));
    }
  }

  async onRun(snapshot: DataSnapshot, context: EventContext) {
    console.log('taskId', context.params.taskId);

    const task: Task = snapshot.val();
    console.log('Found task', task);

    try {
      await this.execTask(context.params.taskId, task);
    } catch (e) {
      console.error(e);
      task.time = Date.now(); // Set last change time

      // Log error
      if (!task.errors) {
        task.errors = [];
      }
      task.errors.unshift(e.message ? e.message : 'UNKNOWN');

      if (e.temporary) { // Reset Temporary Errors
        if (e instanceof TryAgainSoonResetAuxiliaryError) {
          if (task.auxiliary) {
            delete task.auxiliary;
            delete task.tries;
          }
        } else if (e instanceof TryAgainSoonError) {
          task.errors.shift(); // Remove the error string
          task.tries = (task.tries || 0) + 1
        }

        console.log('Temporary error, back to queue');
        await this.queueRef.child(context.params.taskId).set(task);
      } else { // Move task to failed
        task.failed = e.permanent ? 100 : (task.failed || 0) + 1;

        if (task.refId && task.collection) {
          await LogsService.log(admin.firestore().collection(task.collection).doc(task.refId), 'taskError', {
            permanent: Boolean(e.permanent),
            error: String(e)
          });
        }

        const failedRef = e.permanent ? this.unrecoverableRef : this.failedRef;
        console.log('Error, send to ' + failedRef.path);
        await failedRef.child(context.params.taskId).set(task);
      }
    }

    return snapshot.ref.remove();
  }

  async onRunFinished(snapshot: DataSnapshot, context: EventContext) {
    const task: Task = snapshot.val();

    let tracker = undefined;

    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      await trackerRef.transaction(value => {
        tracker = (!value || value === 0) ? null : value;
        return tracker;
      });
    }

    const queueExists = (await this.queueRef.limitToFirst(1).once('value')).exists();
    const runExists = (await this.runRef.limitToFirst(1).once('value')).exists();

    const runner: TaskManager = this.getRunner(task.type);
    const tasks = await runner.postRun(task, this.manageRef.child(task.type), tracker);
    await this.create(tasks);

    // To avoid collision between this function and onQueueCreate
    return queueExists || runExists ? this.addRunsFromQueue() : null;
  }

  randomTaskPrefix() {
    return Math.random().toString(36).substring(2, 6)
  }

  taskID(task: Task, prefixSuggestion?: string): string {
    // MD5 returns "input is invalid type" if given undefined
    const queryString = md5(JSON.stringify(task.query || ''));
    const dateString = md5(JSON.stringify(task.dates));
    const prefix = task.priority ? '-priority' : prefixSuggestion || this.randomTaskPrefix();

    return [prefix, task.type, task.subType, queryString, dateString].join('-');
  }

  // This spreads the tasks as much as possible, by task type and task refId
  setTasksIds(tasks: InitialTask<any>[]) {
    const prefixes = new Array(tasks.length).fill(0).map(_ => this.randomTaskPrefix()).sort();
    const buckets: Dictionary<Set<InitialTask<any>>> = {};
    tasks.forEach(task => {
      const refId = task.refId || '';
      if (!(refId in buckets)) {
        buckets[refId] = new Set();
      }
      buckets[refId].add(task);
    });

    const refs = Object.keys(buckets);
    const refBuckets: Dictionary<Set<string>> = {};
    refs.forEach(ref => {
      const type = buckets[ref].values().next().value.type;
      if (!(type in refBuckets)) {
        refBuckets[type] = new Set();
      }
      refBuckets[type].add(ref);
    });

    // First flat the references to be as far as possible
    const flatRefs: string[] = [];
    while (flatRefs.length < Object.keys(buckets).length) {
      Object.entries(refBuckets).forEach(([type, ids]) => {
        for (const ref of ids) {
          flatRefs.push(ref);
          ids.delete(ref);
          break;
        }
      });
    }

    // For each ref, take up to 1 task, repeat until done
    const flatTasks: Task[] = [];
    while (flatTasks.length < tasks.length) {
      flatRefs.forEach(ref => {
        for (const task of buckets[ref]) {
          flatTasks.push(task as Task);
          buckets[ref].delete(task);
          break;
        }
      });
    }

    for (let i = 0; i < tasks.length; i++) {
      // Some tasks already have `taskId`, because of pagination / async, do not overwrite
      flatTasks[i].taskId = flatTasks[i].taskId || this.taskID(flatTasks[i], prefixes[i]);
    }
  }

  // Do not update all tasks at once: Error: trigger_payload_too_large
  async create(tasks: InitialTask<any>[], batchTracker = false, track = true) {
    console.log('Creating', tasks.length, 'tasks');
    if (tasks.length === 0) {
      return 0;
    }

    // Convert all date objects to a string
    tasks.forEach(task => {
      task.dates = dateRangeToStringRange(task.dates);
    });


    if (track) {
      // Create trackers
      if (batchTracker) {
        await this.trackerRef.transaction(trackerVal => {
          const tracker = trackerVal || {};
          tasks.forEach((task: InitialTask) => {
            if (task.tracker) {
              const paths = task.tracker.split('/');
              let path = tracker;
              paths.forEach((p, i) => {
                if (i === paths.length - 1) {
                  path[p] = (path[p] || 0) + 1;
                } else {
                  if (!(p in path)) {
                    path[p] = {};
                  }
                  path = path[p];
                }
              });
            }
          });
          return tracker;
        });
      } else { // Only update the current trackers, to avoid conflicts
        const toUpdate: Dictionary<number> = {};
        tasks.forEach(task => {
          if (task.tracker) {
            toUpdate[task.tracker] = (toUpdate[task.tracker] || 0) + 1;
          }
        });
        await Promise.all(Object.keys(toUpdate).map(async k => {
          const trackerRef = this.trackerRef.child(k);
          return trackerRef.transaction(value => (value || 0) + toUpdate[k]);
        }));
      }
    }

    this.setTasksIds(tasks);

    for (const chunk of chunkArray(tasks, 100)) {
      const tasksChunk: { [key: string]: any } = {};
      chunk.forEach(task => tasksChunk[task.taskId] = Object.assign({time: Date.now()}, task));
      await this.queueRef.update(tasksChunk);
    }

    return tasks.length;
  }

  async removeTimedoutRuns() {
    // First validate that there are indeed running tasks
    const runSnapshot = await this.runRef.once('value');
    if (!runSnapshot.exists()) {
      return this.addRunsFromQueue();
    }
    const run: { [key: string]: Task } = runSnapshot.val();

    const promises: Promise<any>[] = Object.keys(run).map(k => {
      const task = run[k];
      if (Date.now() - task.time > 10 * 60 * 1000) { // 10 Minutes is the maximum for cloud functions
        task.failed = (task.failed ? task.failed : 0) + 1;
        if (!task.errors) {
          task.errors = [];
        }
        task.errors.unshift('Timeout');

        return Promise.all([
          this.failedRef.child(k).set(task),
          this.runRef.child(k).remove()
        ]);
      }

      return Promise.resolve();
    });

    return Promise.all(promises);
  }


  async resetFailedTasks(req: express.Request, res: express.Response) {
    await this.addRunsFromFailed(true);
    res.json({message: 'Successfully reset failed tasks'});
  }

  async resetTasker(req: express.Request, res: express.Response) {
    await Promise.all([
      this.unrecoverableRef.remove(),
      this.failedRef.remove(),
      this.queueRef.remove(),
    ]);

    res.json({message: 'Successfully removed all tasks'});
  }

  static taskDaysByDate(): number {
    const date = new Date();
    return 2 * (date.getDate() === 1 ? 31 : (date.getDay() === 1 ? 7 : 1));
  }

  static taskDateRange(days_?: number, from?: Date, minDays?: number): DateRange {
    let days = days_ || Tasker.taskDaysByDate();
    if (minDays) {
      days = Math.max(days, minDays);
    }

    // If specified from date
    if (from) {
      return {
        start: from,
        end: new Date(from.getTime() + days * dayTime)
      }
    }

    // Because today isn't over yet, lets get data up to yesterday
    const end = new Date();
    end.setHours(0, 0, 0, -1);

    return {
      start: new Date(end.getTime() - days * dayTime),
      end
    };
  }

  async cronCreateTasks(overrideOffset = false, type?: string, subType?: string, days?: number, from?: Date, refId?: string, isUsage?: boolean) {
    const timeOffset = overrideOffset ? null : new Date().getHours() * 60;
    console.log('Creating tasks at offset', timeOffset);

    const runners = this.runners.filter(task => !type || task.type === type);
    if (runners.length === 0) {
      throw new ServerError('No runner of this type exists');
    }

    const groupedTasks: InitialTask[][] = await Promise.all(runners.map(r => r.getTasks(timeOffset, days, from, subType, isUsage)));
    const allTasks = groupedTasks.reduce((a, b) => a.concat(b), []);
    let tasks = allTasks.filter(task => !subType || task.subType === subType);
    if (allTasks.length > 0 && tasks.length === 0) {
      throw new ServerError('No tasks with this subType exists');
    }
    if (refId) {
      console.log('Filtering by refId', refId);
      tasks = tasks.filter(task => task.refId === refId);
    }

    return this.create(tasks, true);
  }

  async manualCronCreateTasks(req: express.Request, res: express.Response) {
    const type = req.query.type || undefined;
    const subType = req.query.subType || undefined;
    const days = req.query.days ? Number(req.query.days) : undefined;
    const from = req.query.from ? new Date(req.query.from) : undefined;
    const refId = req.query.refId || undefined;
    const isUsage = !('noUsage' in req.query) || !refId;

    const tasksNumber = await this.cronCreateTasks(true, type, subType, days, from, refId, isUsage);
    res.json({message: 'Successfully created ' + tasksNumber + ' tasks'});
  }

  exportManualCreateApp() {
    const app = express();
    app.get('/', this.manualCronCreateTasks.bind(this));
    app.use(errorMiddleware); // Handle errors

    return app;
  }

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '2GB'
    };

    return {
      resetFailed: functions.https.onRequest(this.resetFailedTasks.bind(this)),
      reset: functions.https.onRequest(this.resetTasker.bind(this)),
      cronRemoveTimedoutRuns: functions.pubsub.schedule('every 5 minutes').timeZone('Europe/London').onRun(this.removeTimedoutRuns.bind(this)),

      onQueueCreate: functions.database.ref('tasks/queue').onCreate(() => this.onQueueCreate()),

      cron: functions.runWith(opts).pubsub.schedule('0 * * * *').timeZone('Europe/London').onRun(() => this.cronCreateTasks()),
      manualCreate: functions.runWith(opts).https.onRequest(this.exportManualCreateApp()),

      onRun: functions.runWith(opts).database.ref('tasks/run/{taskId}').onCreate(this.onRun.bind(this)),
      onRunFinish: functions.database.ref('tasks/run/{taskId}').onDelete(this.onRunFinished.bind(this)),
    }
  }
}
