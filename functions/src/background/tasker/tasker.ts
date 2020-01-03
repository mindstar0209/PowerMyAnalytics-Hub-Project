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
import {TryAgainSoonResetAsyncError, UnrecoverableError} from '../../utils/errors/errors';
import {EventContext} from 'firebase-functions/lib/cloud-functions';
import {DataSnapshot} from 'firebase-functions/lib/providers/database';


export class TaskerLock {
  ref: admin.database.Reference = admin.database().ref().child('tasks').child('lock');

  async isLocked() {
    const lockSnapshot = await this.ref.once('value');
    return lockSnapshot.exists()
  }

  lock() {
    return this.ref.set(new Date().toISOString());
  }

  unlock() {
    return this.ref.remove();
  }
}


export interface InitialTask<D = Date> {
  refId?: string;
  type: string;
  subType?: string;
  dates: DateRange<D>;
  priority: boolean;
  query: any;
  tracker?: string;
}

export interface Task extends InitialTask<string> {
  refId: string;
  subType: string;
  auxiliary?: {
    async?: any;
    page?: any;
  };
  dates: DateRange<string>;
  failed: number;
  time: number;
  errors: string[];
}

export interface TaskManager {
  type: string;

  canRun(task: Task, managerRef: admin.database.Reference): Promise<boolean>;

  preRun(task: Task, managerRef: admin.database.Reference): Promise<void>;

  run(task: Task): Promise<Task[]>;

  postRun(task: Task, managerRef: admin.database.Reference, tracker?: number): Promise<InitialTask<any>[]>;

  getTasks(timeOffset: number | null, days?: number): Promise<InitialTask[]>;
}

export class Tasker {
  lock: TaskerLock = new TaskerLock();

  private readonly splitTaskErrors = new Set(['Timeout', 'Maximum call stack size exceeded']);

  private readonly tasksRef: admin.database.Reference = admin.database().ref().child('tasks');

  private readonly counterRef: admin.database.Reference = this.tasksRef.child('counter');
  private readonly trackerRef: admin.database.Reference = this.tasksRef.child('tracker');
  private readonly manageRef: admin.database.Reference = this.tasksRef.child('management');
  private readonly failedRef: admin.database.Reference = this.tasksRef.child('failed');
  private readonly unrecoverableRef: admin.database.Reference = this.tasksRef.child('unrecoverable');
  private readonly queueRef: admin.database.Reference = this.tasksRef.child('queue');
  private readonly runRef: admin.database.Reference = this.tasksRef.child('run');

  private runnersByType: Dictionary<TaskManager> = {};

  constructor(private runners: TaskManager[]) {
    this.runners.forEach(runner => {
      this.runnersByType[runner.type] = runner
    });
  }

  private async addRunsFromQueue(limit = 200) {
    // Make sure lock is open
    if (await this.lock.isLocked()) {
      return;
    }
    // Lock this function from happening before unlock
    await this.lock.lock();

    // Check how many are currently running
    const runSnapshot = await this.runRef.once('value');
    const runCurrentAmount = limit - (runSnapshot.exists() ? Object.keys(runSnapshot.val()).length : 0);
    if (runCurrentAmount <= 0) {
      return this.lock.unlock();
    }

    // Make sure queue isn't empty
    const queueSnapshot = await this.queueRef.limitToFirst(runCurrentAmount).once('value'); // Get up to `limit` tasks
    if (!queueSnapshot.exists()) {
      await this.lock.unlock();
      return this.addRunsFromFailed();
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
      tasks[tId].time = Date.now(); // Update time to now, so we can track how long it was sitting in run (timeouts)

      // If task is asynchronous, wait before polling
      const waitTime = 'async' in task ? task.waitTime : 0;

      promises.push(wait(waitTime).then(() => Promise.all([
        this.queueRef.child(tId).remove(),
        this.runRef.child(tId).set(task)
      ])));
    });
    promises.push(this.counterRef.set(counter));
    await Promise.all(promises);

    return this.lock.unlock();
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
      .filter(({v}) => v.failed < 3)
      .forEach(({k, v}) => {
        console.log('FailedCounter', v.failed);
        promises.push(this.failedRef.child(k).remove());

        // TODO reconsider
        // // Reset auxiliary data
        // if ('auxiliary' in v) {
        //   delete v.auxiliary;
        // }

        const [lastError] = v.errors;

        // If failure is of time-limit nature, split into 2 tasks
        if (this.splitTaskErrors.has(lastError) && canSplitDateRange(v.dates)) {
          const dateRanges = equallySplitDateRange(v.dates);
          console.log('Failed because of timeout. Trying to split into two tasks', dateRanges);

          dateRanges.forEach((dates: DateRange) => tasks.push({...v, dates: dateRangeToStringRange(dates)}));
        } else {
          tasks.push(v);
        }
      });

    await Promise.all(promises);
    return this.create(tasks);
  }

  private getRunner(type: string): TaskManager {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No connector for task type - ' + type);
    }

    return this.runnersByType[type];
  }

  async execTask(task: Task) {
    const runner: TaskManager = this.getRunner(task.type);

    // Pre task
    await runner.preRun(task, this.manageRef.child(task.type));

    const extraTasks: Task[] = await runner.run(task);
    if (extraTasks.length > 0) {
      // Creating additional tasks
      await this.create(extraTasks);
    }

    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      const trackerSnapshot = await trackerRef.once('value');
      await trackerRef.set(trackerSnapshot.exists() ? trackerSnapshot.val() - 1 : 0)
    }
  }

  async onRun(snapshot: DataSnapshot, context: EventContext) {
    console.log('taskId', context.params.taskId);

    const task: Task = snapshot.val();
    console.log('Found task', task);

    try {
      await this.execTask(task);
    } catch (e) {
      console.error(e);

      // Log error
      if (!task.errors) {
        task.errors = [];
      }
      task.errors.unshift(e.message ? e.message : 'UNKNOWN');

      if (e.temporary) { // Reset Temporary Errors
        if (e instanceof TryAgainSoonResetAsyncError) {
          if (task.auxiliary && task.auxiliary.async) {
            delete task.auxiliary;
          }
        }

        console.log('Temporary error, back to queue');
        await this.queueRef.child(context.params.taskId).set(task);
      } else { // Move task to failed
        task.failed = e.permanent ? 100 : (task.failed || 0) + 1;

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
      const trackerSnapshot = await trackerRef.once('value');
      if (trackerSnapshot.exists()) {
        tracker = trackerSnapshot.val();
        if (tracker === 0) {
          await trackerRef.remove();
        }
      }
    }

    const runner: TaskManager = this.getRunner(task.type);

    const tasks = await runner.postRun(task, this.manageRef.child(task.type), tracker);

    return this.create(tasks);
  }

  taskID(task: Task): string {
    const queryString = md5(JSON.stringify(task.query));
    const dateString = md5(JSON.stringify(task.dates));
    const prefix = task.priority ? '-priority' : Math.random().toString(36).substring(2, 6);

    return [prefix, task.type, task.subType, queryString, dateString].join('-');
  }

  // Do not update all tasks at once: Error: trigger_payload_too_large
  async create(tasks: InitialTask<any>[]) {
    console.log('Creating', tasks.length, 'tasks');

    // Convert all date objects to a string
    tasks.forEach(task => {
      task.dates = dateRangeToStringRange(task.dates);
    });

    // Create trackers
    const trackerSnapshot = await this.trackerRef.once('value');
    const tracker = trackerSnapshot.exists() ? trackerSnapshot.val() : {};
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
    await this.trackerRef.set(tracker);


    for (const chunk of chunkArray(tasks, 100)) {
      const tasksChunk: { [key: string]: any } = {};
      chunk.forEach(task => tasksChunk[this.taskID(task)] = Object.assign({time: Date.now()}, task));
      await this.queueRef.update(tasksChunk);
    }

    return tasks.length;
  }

  async removeTimedoutRuns() {
    // First validate that there are indeed running tasks
    const runSnapshot = await this.runRef.once('value');
    if (!runSnapshot.exists()) {
      return Promise.resolve();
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
          this.failedRef.child(k).remove()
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


  // createTasksDate(tasks: any, dateSensitive = {}, dateInvariant = {}, dateRangeExclusive = {}, overrideQueryDays = {}, days = 30, toDate = null) {
  //   const end = toDate ? new Date(toDate) : new Date();
  //   end.setHours(0, 0, 0, 0);
  //   const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  //
  //   const newTasks = {};
  //   Object.keys(tasks).forEach(taskId => {
  //     const taskStart = new Date(start);
  //     const taskEnd = new Date(end);
  //
  //     // TODO remove after 2020-01-01
  //     if (tasks[taskId].type === 'amazonmws' && tasks[taskId].subType === 'orders' && days === 31) {
  //       taskStart.setFullYear(taskStart.getFullYear() - 2);
  //     }
  //
  //     const isExclusive = dateRangeExclusive[tasks[taskId].type].has(tasks[taskId].subType);
  //     let dateRanges;
  //     if (dateInvariant[tasks[taskId].type].has(tasks[taskId].subType)) { // No need for splits
  //       dateRanges = [{
  //         start: taskEnd,
  //         end: taskEnd
  //       }];
  //     } else {
  //       if (isExclusive) {
  //         taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
  //       }
  //       dateRanges = splitDateRange(start, taskEnd, dateSensitive[tasks[taskId].type], tasks[taskId].subType, isExclusive);
  //     }
  //     if (tasks[taskId].subType in overrideQueryDays[tasks[taskId].type]) {
  //       const newStart = new Date(taskEnd.getTime() - overrideQueryDays[tasks[taskId].type][tasks[taskId].subType] * 24 * 60 * 60 * 1000);
  //
  //       dateRanges = [{
  //         start: newStart,
  //         end: taskEnd
  //       }];
  //     }
  //
  //     dateRanges.forEach(dateRange => {
  //       newTasks[taskId + '-' + dateRange.start.getTime()] = Object.assign({
  //         dates: {
  //           start: dateRange.start.toISOString().substr(0, 10),
  //           end: dateRange.end.toISOString().substr(0, 10)
  //         },
  //         isExclusive
  //       }, tasks[taskId]);
  //     });
  //   });
  //
  //   return this.create(newTasks);
  // }

  static taskDaysByDate(): number {
    const date = new Date();
    return 2 * (date.getDate() === 1 ? 31 : (date.getDay() === 1 ? 7 : 1));
  }

  static taskDateRange(days_?: number): DateRange {
    const days = days_ || Tasker.taskDaysByDate();
    const end = new Date();
    end.setHours(0, 0, 0, 0);

    return {
      start: new Date(end.getTime() - days * dayTime),
      end
    };
  }

  async cronCreateTasks(overrideOffset = false, type = null, subType = null) {
    const timeOffset = overrideOffset ? null : new Date().getHours() * 60;

    const runners = this.runners.filter(task => !type || task.type === type);
    const groupedTasks: InitialTask[][] = await Promise.all(runners.map(r => r.getTasks(timeOffset)));
    const tasks = groupedTasks.reduce((a, b) => a.concat(b), [])
      .filter(task => !subType || task.subType === subType);

    return this.create(tasks);
  }

  async manualCronCreateTasks(req: express.Request, res: express.Response) {
    const type = req.query.type || null;
    const subType = req.query.subType || null;

    const tasksNumber = await this.cronCreateTasks(true, type, subType);
    res.json({message: 'Successfully created ' + tasksNumber + ' tasks'});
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

      onQueueCreate: functions.database.ref('tasks/queue').onCreate(() => this.addRunsFromQueue()),
      onRunsFinish: functions.database.ref('tasks/run').onDelete(() => this.addRunsFromQueue()),

      cron: functions.runWith(opts).pubsub.schedule('0 * * * *').timeZone('Europe/London').onRun(() => this.cronCreateTasks()),
      manualCreate: functions.runWith(opts).https.onRequest(this.manualCronCreateTasks.bind(this)),

      onRun: functions.runWith(opts).database.ref('tasks/run/{taskId}').onCreate(this.onRun.bind(this)),
      onRunFinish: functions.database.ref('tasks/run/{taskId}').onDelete(this.onRunFinished.bind(this)),
    }
  }
}
