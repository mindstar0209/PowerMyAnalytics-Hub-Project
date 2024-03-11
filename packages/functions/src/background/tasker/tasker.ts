import {admin} from '../../firebase';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dateRangeToStringRange, dayOffset, mysqlDate, toShortISO} from '../../../../shared/utils/date/date';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {
  ServerError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
  UnrecoverableError,
} from '../../utils/errors/errors';
import {EventContext} from 'firebase-functions/lib/v1/cloud-functions';
import {DataSnapshot} from 'firebase-functions/lib/v1/providers/database';
import {LogsService} from '../../services/logs/logs.service';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {retry} from '../../utils/retry/retry';
import {currentTotalMemory} from '../../../../shared/utils/inspect/memory';
import {SystemLogEntry, SystemLogsService} from '../../services/system-logs/system-logs.service';
import {cloneDeep} from 'lodash';
import {organizationsService, sql} from '../../services';
import {wait} from '../../../../shared/utils/wait/wait';
import {flatArrayList} from '../../utils/flat-array/flat-array';
import {Telemetry} from '../../../../shared/utils/monitoring/Telemetry';
import {Resource} from '@opentelemetry/resources';
import {ExplicitBucketHistogramAggregation, InstrumentType, View} from '@opentelemetry/sdk-metrics';
import {Meter, Histogram, Counter, ValueType, ObservableGauge} from '@opentelemetry/api';
import {Reference} from 'firebase-admin/database';
import {augmentConsole} from '../../../../shared/utils/logger';

const md5 = require('js-md5');
const moment = require('moment-timezone');

// Tasker is using different Realtime Database instance in order to relax the default Realtime Database usage
const PROJECT_ID = 'power-my-analytics';
const RTDBInstance = 'power-my-analytics-tasker';
export const taskerApp = admin.initializeApp(
  {
    projectId: PROJECT_ID,
    databaseURL: `https://${RTDBInstance}.firebaseio.com`,
  },
  RTDBInstance
);

const shouldReport = (chance = 0.02) => (Math.random() < chance ? chance : false);

export class TaskerLock {
  ref: admin.database.Reference = admin.database(taskerApp).ref().child('tasks').child('lock');

  memoryLockTime = 0;
  lockMetric = Telemetry.getOrCreateMeter({
    name: 'taskerLock',
  });
  lockTimeCounter = this.lockMetric.meter.createHistogram('tasker_memory_lock_time_s', {
    unit: 's',
  });
  lockWaitersCounter = this.lockMetric.meter.createCounter('tasker_memory_lock_waiters');

  isLocked(ms: number) {
    return Date.now() - ms < 60 * 1000;
  }

  lock(): Promise<any> {
    // Memory lock is used so no two functions come here at the same time
    if (this.isLocked(this.memoryLockTime)) {
      throw new Error('Memory Lock exists');
    }
    this.memoryLockTime = Date.now();

    return new Promise<void>(async (resolve, reject) => {
      await this.ref.transaction(lock => {
        console.log('Lock', lock);
        if (lock && this.isLocked(new Date(lock).getTime())) {
          this.memoryLockTime = 0;
          this.lockWaitersCounter.add(1);
          reject(new Error('Lock exists'));
          return; // Abort transaction
        }
        return new Date().toISOString();
      });
      resolve();
    });
  }

  unlock() {
    const diff = Date.now() - this.memoryLockTime;
    this.lockTimeCounter.record(diff / 1000);
    this.memoryLockTime = 0;
    return this.ref.remove();
  }
}

export interface InitialTask<D = Date> {
  refId?: string;
  collection?: string;
  type: string;
  subType?: string; // TODO remove
  dates: DateRange<D>;
  priority?: boolean;
  jobId?: number;
  query?: any;
  tracker?: string;
  taskCreationTime?: number;
  jobCreationTime?: number;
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
  startedRunning: boolean; // TODO remove
  lastError?: string;
}

export interface TaskManager {
  type: string;

  asyncPrefix: string;

  canRun(task: Task, management: any): boolean;

  localPreRun(task: Task, management: any, exists: boolean): void;

  preRun(task: Task, managerRef: admin.database.Reference): Promise<void>;

  run(task: Task): Promise<Task[]>;

  postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null): Promise<InitialTask<any>[]>;

  getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]>;
}

class TaskerMonitor {
  // private retriesMeter: Histogram;
  public taskerMetric!: Meter;

  // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
  public timeInQueueCounter!: Histogram; // = this.taskerMetric.createHistogram('tasker_time_in_queue_s', {

  // record how many tasks are enqueued and dequeued per second (to show a chart of these values over time,
  // and to alert if there are too many tasks enqueued or dequeued per second)
  public taskerEnqueudTasksCounter!: Counter;
  public taskerDequeudTasksCounter!: Counter;

  public taskerRunEnqueudTasksCounter!: Counter;
  public taskerRunDequeudTasksCounter!: Counter;

  // record how many tasks are pending (in queue or in run) at any given time,  to alert if there are too many tasks pending,
  // and to show a chart of these values over time, to detect if the the tasking keeps up with the demand
  // public pendingTasksUpDownCounter: Counter;

  // record how much time a task is waiting in the system, from the time it was created until it was processed
  // public taskTimeSinceCreationCounter: Histogram;
  // record how much time a job is waiting in the system, from the time it was created until it was processed
  public jobTimeSinceCreationCounter!: Histogram;
  // record how many jobs are pending (in queue or in run) at any given time,  to alert if there are too many jobs pending,
  public pendingJobsUpDownCounter!: Counter;

  // record how many tasks are currently running
  // public runUpDownCounter: Counter;

  // record how many tasks starts to run per second
  public runPerSecondCounter!: Counter;

  // record how much time a task is running
  public runTimeCounter!: Histogram;
  public addRunFromFailedCounter!: Counter;

  constructor() {
    const {meter} = Tasker.createOrGetMeter(5 * 60000);
    this.taskerMetric = meter;

    // this.retriesMeter = this.taskerMetric.createHistogram('tasker_retries', {valueType: ValueType.INT});
    // record how many tasks are added to the queue from the failed queue
    this.addRunFromFailedCounter = this.taskerMetric.createCounter('tasker_add_run_from_failed_counter');

    // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
    this.timeInQueueCounter = this.taskerMetric.createHistogram('tasker_time_in_queue_m', {
      unit: 'm',
    });

    // record how many tasks are enqueued and dequeued per second (to show a chart of these values over time,
    // and to alert if there are too many tasks enqueued or dequeued per second)
    this.taskerEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_enqueud_tasks');
    this.taskerDequeudTasksCounter = this.taskerMetric.createCounter('tasker_dequeud_tasks');

    this.taskerRunEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_run_enqueud_tasks');
    this.taskerRunDequeudTasksCounter = this.taskerMetric.createCounter('tasker_run_dequeud_tasks');

    // the following commented out metrics are expensive, so we'll enable them only when we need them
    // record how many tasks are pending (in queue or in run) at any given time,  to alert if there are too many tasks pending,
    // and to show a chart of these values over time, to detect if the the tasking keeps up with the demand
    // this.pendingTasksUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_pending_tasks');
    // record how much time a task is waiting in the system, from the time it was created until it was processed
    // this.taskTimeSinceCreationCounter = this.taskerMetric.createHistogram('tasker_task_total_lifetime_s', {
    //   unit: 's',
    // });
    // record how much time a job is waiting in the system, from the time it was created until it was processed
    this.jobTimeSinceCreationCounter = this.taskerMetric.createHistogram('tasker_job_total_lifetime_s', {
      unit: 's',
    });
    // record how many jobs are pending (in queue or in run) at any given time,  to alert if there are too many jobs pending,
    this.pendingJobsUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_pending_jobs');

    // record how many tasks are currently running
    // this.runUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_run_up_down_counter');
    // record how many tasks starts to run per second
    this.runPerSecondCounter = this.taskerMetric.createCounter('tasker_run_per_second_counter');

    // record how much time a task is running
    this.runTimeCounter = this.taskerMetric.createHistogram('tasker_run_time_s', {
      unit: 's',
    });
  }
}
export class Tasker {
  lock: TaskerLock = new TaskerLock();
  readonly tasksRef: admin.database.Reference = admin.database(taskerApp).ref().child('tasks');
  readonly counterRef: admin.database.Reference = this.tasksRef.child('counter');
  readonly trackerRef: admin.database.Reference = this.tasksRef.child('tracker');
  readonly manageRef: admin.database.Reference = this.tasksRef.child('management');
  readonly failedRef: admin.database.Reference = this.tasksRef.child('failed');
  readonly unrecoverableRef: admin.database.Reference = this.tasksRef.child('unrecoverable');
  readonly queueRef: admin.database.Reference = this.tasksRef.child('queue');
  readonly runRef: admin.database.Reference = this.tasksRef.child('run');
  private readonly splitTaskErrors = new Set(['Something went wrong']);
  private runnersByType: Dictionary<TaskManager> = {};
  // // private retriesMeter: Histogram;
  // private taskerMetric!: Meter;

  // // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
  // private timeInQueueCounter!: Histogram; // = this.taskerMetric.createHistogram('tasker_time_in_queue_s', {

  // // record how many tasks are enqueued and dequeued per second (to show a chart of these values over time,
  // // and to alert if there are too many tasks enqueued or dequeued per second)
  // private taskerEnqueudTasksCounter!: Counter;
  // private taskerDequeudTasksCounter!: Counter;

  // private taskerRunEnqueudTasksCounter!: Counter;
  // private taskerRunDequeudTasksCounter!: Counter;

  // // record how many tasks are pending (in queue or in run) at any given time,  to alert if there are too many tasks pending,
  // // and to show a chart of these values over time, to detect if the the tasking keeps up with the demand
  // // private pendingTasksUpDownCounter: Counter;

  // // record how much time a task is waiting in the system, from the time it was created until it was processed
  // // private taskTimeSinceCreationCounter: Histogram;
  // // record how much time a job is waiting in the system, from the time it was created until it was processed
  // private jobTimeSinceCreationCounter!: Histogram;
  // // record how many jobs are pending (in queue or in run) at any given time,  to alert if there are too many jobs pending,
  // private pendingJobsUpDownCounter!: Counter;

  // // record how many tasks are currently running
  // // private runUpDownCounter: Counter;

  // // record how many tasks starts to run per second
  // private runPerSecondCounter!: Counter;

  // // record how much time a task is running
  // private runTimeCounter!: Histogram;

  // record how many tasks are added to the queue from the failed queue
  // private addRunFromFailedCounter!: Counter;

  private monitor: TaskerMonitor = new TaskerMonitor();
  constructor(private runners: TaskManager[]) {
    this.runners.forEach(runner => {
      this.runnersByType[runner.type] = runner;
    });

    // this.initMetricCounters();
  }

  // private initMetricCounters() {
  //   const {meter} = Tasker.createOrGetMeter(5 * 60000);
  //   this.taskerMetric = meter;

  //   // this.retriesMeter = this.taskerMetric.createHistogram('tasker_retries', {valueType: ValueType.INT});
  //   // record how many tasks are added to the queue from the failed queue
  //   this.addRunFromFailedCounter = this.taskerMetric.createCounter('tasker_add_run_from_failed_counter');

  //   // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
  //   this.timeInQueueCounter = this.taskerMetric.createHistogram('tasker_time_in_queue_m', {
  //     unit: 'm',
  //   });

  //   // record how many tasks are enqueued and dequeued per second (to show a chart of these values over time,
  //   // and to alert if there are too many tasks enqueued or dequeued per second)
  //   this.taskerEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_enqueud_tasks');
  //   this.taskerDequeudTasksCounter = this.taskerMetric.createCounter('tasker_dequeud_tasks');

  //   this.taskerRunEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_run_enqueud_tasks');
  //   this.taskerRunDequeudTasksCounter = this.taskerMetric.createCounter('tasker_run_dequeud_tasks');

  //   // the following commented out metrics are expensive, so we'll enable them only when we need them
  //   // record how many tasks are pending (in queue or in run) at any given time,  to alert if there are too many tasks pending,
  //   // and to show a chart of these values over time, to detect if the the tasking keeps up with the demand
  //   // this.pendingTasksUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_pending_tasks');
  //   // record how much time a task is waiting in the system, from the time it was created until it was processed
  //   // this.taskTimeSinceCreationCounter = this.taskerMetric.createHistogram('tasker_task_total_lifetime_s', {
  //   //   unit: 's',
  //   // });
  //   // record how much time a job is waiting in the system, from the time it was created until it was processed
  //   this.jobTimeSinceCreationCounter = this.taskerMetric.createHistogram('tasker_job_total_lifetime_s', {
  //     unit: 's',
  //   });
  //   // record how many jobs are pending (in queue or in run) at any given time,  to alert if there are too many jobs pending,
  //   this.pendingJobsUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_pending_jobs');

  //   // record how many tasks are currently running
  //   // this.runUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_run_up_down_counter');
  //   // record how many tasks starts to run per second
  //   this.runPerSecondCounter = this.taskerMetric.createCounter('tasker_run_per_second_counter');

  //   // record how much time a task is running
  //   this.runTimeCounter = this.taskerMetric.createHistogram('tasker_run_time_s', {
  //     unit: 's',
  //   });
  // }

  static createOrGetMeter(exportFrequency: number) {
    const buckets = [0];

    for (let i = 0; i < 19; i++) {
      buckets.push(0.1 * 2 ** i);
    }

    return Telemetry.getOrCreateMeter({
      resource: new Resource({
        'service.name': 'tasker',
        'service.namespace': 'v3' + Math.random().toFixed(5),
        'service.instance.id': process.pid,
      }),
      name: 'tasker-meter',
      version: '0.1.0',
      exportIntervalMillis: exportFrequency,
      views: [
        new View({
          name: 'tasker_time_in_queue_m_view_3',
          description: 'Counts the number of pending tasks',
          instrumentType: InstrumentType.HISTOGRAM,
          instrumentName: 'tasker_time_in_queue_s',
          instrumentUnit: 'm',
          aggregation: new ExplicitBucketHistogramAggregation(buckets, true),
        }),
        new View({
          name: 'tasker_time_in_run_queue_m_view',
          description: 'Counts the number of pending tasks',
          instrumentType: InstrumentType.HISTOGRAM,
          instrumentName: 'tasker_time_in_run_queue_s',
          instrumentUnit: 'm',
          aggregation: new ExplicitBucketHistogramAggregation(buckets, true),
        }),
      ],
    });
  }

  static taskDaysByDate(): number {
    // const date = new Date();
    // return 2 * (date.getDate() === 1 ? 30 : (date.getDay() === 1 ? 7 : 1));
    return 7;
  }

  static taskDateRange(days_?: number, from?: string, minDays?: number, timezone?: string): DateRange<string> {
    let days = days_ || Tasker.taskDaysByDate();
    if (minDays) {
      days = Math.max(days, minDays);
    }

    let startDate, endDate;
    // If specified from date
    if (from) {
      startDate = moment.tz(from, timezone as any);
      endDate = startDate.clone().add(days, 'days');
    } else {
      // Because today isn't over yet, lets get data up to yesterday
      let now = moment();
      if (timezone) {
        now = now.tz(timezone);
      }
      endDate = now.set({hour: 0, minute: 0, second: 0, millisecond: -1});
      startDate = endDate.clone().add(-days, 'days');
    }

    return {
      start: toShortISO(startDate),
      end: toShortISO(endDate),
    };
  }

  incrementCounter(task: Task, counter: any) {
    if (!(task.type in counter)) {
      counter[task.type] = {};
    }
    if (!(task.subType in counter[task.type])) {
      counter[task.type][task.subType] = 0;
    }
    counter[task.type][task.subType] += 1;
  }

  async addRunsForever() {
    const waitTime = 5000;
    const startTime = Date.now();
    let maxRunTime = 0;
    while (true) {
      const addStart = Date.now();
      await this.addRunsFromQueue();
      maxRunTime = Math.max(Date.now() - addStart, maxRunTime);
      // Run until 1 minute passes roughly
      if (Date.now() + waitTime + maxRunTime > startTime + 60000) {
        break;
      }
      await wait(waitTime);
    }

    return;
  }

  async addRunsFromQueue(limit = 1500) {
    // Lock this function from happening if lock doesn't exist
    try {
      await this.lock.lock();
    } catch (e) {
      console.log(`failed to lock, with error: ${e.message}, exiting`);
      return;
    }

    // Get management object
    const managementSnapshot = await this.manageRef.once('value');
    const management = managementSnapshot.exists() ? managementSnapshot.val() : {};

    // Make sure run is not overrun
    const runSnapshot = await this.runRef.once('value');
    if (runSnapshot.exists()) {
      const runTasks: Task[] = Object.values(runSnapshot.val());
      if (runTasks.length >= limit) {
        // TODO create a counter outside of downloading the list over and over
        console.log('Not adding from queue, run has enough tasks');
        return this.lock.unlock();
      }

      // Augment management using existing runs
      runTasks.forEach(task => {
        let runner: TaskManager;
        try {
          runner = this.getRunner(task.type);
        } catch (e) {
          // if task doesn't have runner, skip the task
          return;
        }

        if (!(task.type in management)) {
          management[task.type] = {};
        }
        runner.localPreRun(task, management[task.type], true);
      });
    }

    let queueQuery: any = this.queueRef;
    const runLastTasks = Math.random() < 0.5;
    console.log('runLastTasks', runLastTasks);
    if (runLastTasks) {
      // 50% of the time
      queueQuery = queueQuery.orderByChild('time');
    }
    let queueSnapshot = await queueQuery.limitToFirst(limit).once('value'); // Get up to `limit` tasks

    // If empty queue, run from failed
    if (!queueSnapshot.exists()) {
      await this.addRunsFromFailed();
      return this.lock.unlock();
    }

    const counterSnapshot = await this.counterRef.once('value');
    const counter = counterSnapshot.exists() ? counterSnapshot.val() : {};

    const tasks: {[key: string]: any} = {};
    const queueUpdate: {[key: string]: null} = {};
    const promises: Promise<any>[] = [];

    let lastTaskKey = '';
    let lastTaskTime = 0;

    while (true) {
      const queue: Dictionary<Task> = queueSnapshot.val();

      // Check for each task if it can be ran
      for (const [tId, task] of Object.entries(queue)) {
        this.incrementCounter(task, counter);

        let runner: TaskManager;
        try {
          runner = this.getRunner(task.type);
        } catch (e) {
          // if task doesn't have runner, skip the task
          console.error(e);
          continue;
        }

        if (!(task.type in management)) {
          management[task.type] = {};
        }

        lastTaskKey = tId;
        lastTaskTime = Math.max(lastTaskTime, task.time);

        if (runner.canRun(task, management[task.type])) {
          runner.localPreRun(task, management[task.type], false);

          task.time = Date.now();
          task.startedRunning = false;
          tasks[tId] = task;
          queueUpdate[tId] = null;
        } else {
          // console.log(Object.keys(tasks).length, 'Can\'t run', tId)
        }
      }

      const tasksList = Object.keys(tasks);
      if (tasksList.length > (limit * 3) / 4) {
        console.log(`Too many tasks, breaking, ${tasksList.length} > ${(limit * 3) / 4}`);
        break;
      }

      console.log('Next page, after', lastTaskKey);

      if (runLastTasks) {
        try {
          queueSnapshot = await this.queueRef
            .orderByChild('time')
            .startAt(lastTaskTime)
            .limitToFirst(limit)
            .once('value');
        } catch (e) {
          console.error(`error reading queue by time, limit ${limit}, startAt ${lastTaskTime} `, e);
          throw e;
        }
      } else {
        try {
          queueSnapshot = await this.queueRef.orderByKey().startAt(lastTaskKey).limitToFirst(limit).once('value');
        } catch (e) {
          console.error(`error reading queue by key, limit ${limit}, startAt ${lastTaskKey} `, e);
          throw e;
        }
      }

      const val = queueSnapshot.val();
      if (Object.keys(val).length <= 1) {
        console.log('No more tasks');
        break;
      }
    }

    const tasksCounter = Object.keys(tasks).length;

    console.log('Creating', tasksCounter, 'tasks');

    for (const task of Object.values(tasks)) {
      const runner: TaskManager = this.getRunner(task.type);
      const manageRef = this.manageRef.child(task.type);
      promises.push(runner.preRun(task, manageRef));
      const taskMeta = Tasker.getTaskMeta(task);
      const chance = shouldReport();
      if (chance) {
        this.monitor.taskerDequeudTasksCounter.add(1 / chance, taskMeta);
      }
      this.monitor.taskerRunEnqueudTasksCounter.add(1, taskMeta);
    }

    promises.push(this.queueRef.update(queueUpdate)); // Remove all from queue
    promises.push(this.chunkUpdate(this.runRef, Object.values(tasks))); // Run all tasks
    promises.push(this.counterRef.set(counter)); // Update counter

    try {
      await Promise.all(promises);

      // Reset failed runs when can't create many tasks
      if (tasksCounter < limit / 10) {
        await this.addRunsFromFailed();
      }
    } catch (e) {
      console.error(e);
    }
    return this.lock.unlock();
  }

  async addRunsFromFailed(resetFailed = false, type?: string) {
    console.log('addRunsFromFailed');
    const failedSnapshot = await this.failedRef.orderByChild('failed').endBefore(3).once('value');
    if (!failedSnapshot.exists()) {
      return Promise.resolve();
    }

    const failed: Dictionary<Task> = failedSnapshot.val();
    if (type) {
      Object.entries(failed).forEach(([k, v]: [string, Task]) => {
        if (v.type !== type) {
          delete failed[k];
        }
      });
    }

    const tasks: Task[] = [];
    const promises: Promise<any>[] = [];
    Object.keys(failed)
      .map((k): {k: string; v: Task} => ({k, v: {...failed[k], failed: resetFailed ? 0 : failed[k].failed}}))
      .filter(({v}) => !v.failed || v.failed < 3)
      .forEach(({k, v}) => {
        const [lastError] = v.errors || ['NONE'];
        this.monitor.addRunFromFailedCounter.add(1, {
          ...Tasker.getTaskMeta(v),
          lastError: lastError,
          failedCount: v.failed,
        });

        // If failure is of time-limit nature, split into 2 tasks
        if (v.type !== 'db' && this.splitTaskErrors.has(lastError) && canSplitDateRange(v.dates)) {
          v.failed = v.failed ? v.failed - 1 : 0;
          const dateRanges = equallySplitDateRange(v.dates);
          // console.log('Failed because of timeout. Trying to split into two tasks', dateRanges);

          if (v.auxiliary && v.auxiliary.async && !v.auxiliary.page) {
            delete v.auxiliary;
          }

          dateRanges.forEach((dates: DateRange, i) =>
            tasks.push({
              ...v,
              taskId: v.taskId + '-' + i,
              dates: dateRangeToStringRange(dates),
            })
          );

          if (v.tracker) {
            const trackerRef = this.trackerRef.child(v.tracker);
            const update = () => trackerRef.transaction(value => value + dateRanges.length - 1);
            promises.push(retry(update));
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

  async execTask(taskId: string, task: Task): Promise<{extraTasks: number; trackerValue: number | null}> {
    const runner: TaskManager = this.getRunner(task.type);

    const extraTasks: Task[] = await runner.run(task);
    if (extraTasks.length > 0) {
      extraTasks.filter(t => t.taskId).forEach(t => delete t.taskId);
      // Async tasks for the first time should go to end of queue
      const isPreviousAsync = task.auxiliary && task.auxiliary.async;
      const isNextAsync = extraTasks[0].auxiliary && extraTasks[0].auxiliary.async;

      const newTaskPrefix =
        !isPreviousAsync && isNextAsync
          ? (extraTasks[0].priority ? '-' + runner.asyncPrefix : runner.asyncPrefix) + '-'
          : '';
      extraTasks[0].taskId = newTaskPrefix + taskId;

      // Creating additional tasks
      console.log('Creating extra tasks', extraTasks.length);
      await this.create(extraTasks);
    }

    let trackerValue = null;
    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      const update = () =>
        trackerRef.transaction(value => {
          if (isNaN(value)) {
            console.warn('Tracker before update', value);
          }
          trackerValue = Math.max((value || 0) - 1, 0) || 0;
          return trackerValue;
        });
      await retry(update);
    }

    return {extraTasks: extraTasks.length, trackerValue};
  }

  async onRun(snapshot: DataSnapshot, context: EventContext) {
    console.log('taskId', context.params.taskId);

    // Make sure task exists. This trigger might be called multiple times.
    const curSnapshot = await snapshot.ref.once('value');
    if (!curSnapshot.exists()) {
      console.log('Skipping task, already done');
      return;
    }

    const startTime = Date.now();

    // Make sure status is updated
    await snapshot.ref.update({startedRunning: true, time: startTime});

    const task: Task = snapshot.val();
    console.log('Found task', task);

    const taskMeta = Tasker.getTaskMeta(task);
    augmentConsole(taskMeta);
    this.monitor.taskerRunDequeudTasksCounter.add(1, taskMeta);
    // this.pendingTasksUpDownCounter.add(-1, taskMeta);
    if (shouldReport()) {
      this.monitor.timeInQueueCounter.record((startTime - task.time) / 60_1000, taskMeta);
    }

    const log = await SystemLogsService.log(
      'jobs_tasks',
      {
        jobId: task.jobId || null,
        date: mysqlDate(new Date(startTime)),
        type: task.type,
        start: toShortISO(task.dates.start),
        end: toShortISO(task.dates.end),
        auxiliary: task.auxiliary ? JSON.stringify(task.auxiliary) : null,
      },
      30000
    );

    let updatePayload: Dictionary = {};

    try {
      // this.runUpDownCounter.add(1, taskMeta);
      this.monitor.runPerSecondCounter.add(1, taskMeta);
      const taskInfo = await this.execTask(context.params.taskId, task);
      updatePayload = {...updatePayload, ...taskInfo};
    } catch (e) {
      task.time = Date.now(); // Set last change time

      // Log error
      if (!task.errors) {
        task.errors = [];
      }
      task.errors.unshift(e.message ? e.message : 'UNKNOWN');
      updatePayload.error = e.message;

      if (e.temporary) {
        // Reset Temporary Errors
        if (e instanceof TryAgainSoonResetAuxiliaryError) {
          if (task.auxiliary) {
            delete task.auxiliary;
            delete task.tries;
          }
        } else if (e instanceof TryAgainSoonError) {
          task.errors.shift(); // Remove the error string
          task.tries = (task.tries || 0) + 1;
        }

        console.log('Temporary error, back to queue', e.message);
        await this.queueRef.child(context.params.taskId).set(task);
        updatePayload.errorType = 'temp';
      } else {
        // Move task to failed
        console.error(e);

        task.failed = (task.failed || 0) + 1;
        updatePayload.errorCount = task.failed;

        if (task.refId && task.collection && !e.temporary) {
          await LogsService.log(admin.firestore().collection(task.collection).doc(task.refId), 'taskError', {
            permanent: Boolean(e.permanent),
            error: String(e),
          });
        }

        // Log failed jobs
        if (e.permanent || task.failed >= 3) {
          const jobLogEntry = new SystemLogEntry(sql, 'jobs');
          jobLogEntry.insertId = task.jobId;
          await jobLogEntry.update({finishDate: mysqlDate(new Date()), status: 'failed'});
        }

        if (e.permanent) {
          console.log('Error, send to unrecoverable');
          updatePayload.errorType = 'unrecoverable';
          // await this.unrecoverableRef.child(context.params.taskId).set(task); // no need for this dead letter queue, we have logs in pma-meta
        } else {
          console.log('Error, send to failed');
          updatePayload.errorType = 'failed';

          if (task.failed < 3) {
            // move to failed only tasks that we want to retry, we do not want to save failed tasks forever, its affect the rtdb load
            await this.failedRef.child(context.params.taskId).set(task);
          }
        }
      }
    }
    updatePayload.executionTime = (Date.now() - startTime) / 1000;
    await log.update(updatePayload);

    // this.runUpDownCounter.add(-1, taskMeta);
    if (shouldReport()) {
      this.monitor.runTimeCounter.record(updatePayload.executionTime, taskMeta);
    }
    // if (task.taskCreationTime) {
    //   this.taskTimeSinceCreationCounter.record((Date.now() - task.taskCreationTime) / 1000, taskMeta);
    // }

    return snapshot.ref.remove();
  }

  async onRunFinished(snapshot: DataSnapshot, context: EventContext) {
    const task: Task = snapshot.val();

    let tracker = undefined;

    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      const update = () =>
        trackerRef.transaction(value => {
          tracker = value;
          return !value || value === 0 ? null : value;
        });
      await retry(update);

      if (tracker === null || tracker === undefined) {
        // prevent parallel postRuns
        return;
      }
      tracker = tracker || null;
    }

    const runner: TaskManager = this.getRunner(task.type);
    const tasks = await runner.postRun(task, this.manageRef.child(task.type), tracker);

    // if job is done, add metrics
    if (!tasks?.length && !tracker) {
      const taskMeta = Tasker.getTaskMeta(task);
      if (task.jobCreationTime) {
        this.monitor.jobTimeSinceCreationCounter.record((Date.now() - task.jobCreationTime) / 1000, taskMeta);
      }
      this.monitor.pendingJobsUpDownCounter.add(-1, taskMeta);
    }

    await this.create(tasks);
  }

  randomTaskPrefix() {
    return Math.random().toString(36).substring(2, 6);
  }

  taskID(task: Task, prefixSuggestion?: string): string {
    // MD5 returns "input is invalid type" if given undefined
    const queryString = md5((task.refId || '') + JSON.stringify(task.query || ''));
    const dateString = md5(JSON.stringify(task.dates));
    const prefix = task.priority ? '-priority' : prefixSuggestion || this.randomTaskPrefix();

    return [prefix, task.type, task.subType, queryString, dateString].join('-');
  }

  // This spreads the tasks as much as possible, by task type and task refId
  setTasksIds(tasks: InitialTask<any>[]) {
    const typeBuckets: Dictionary<Set<InitialTask>> = {};
    tasks.forEach(task => {
      if (!(task.type in typeBuckets)) {
        typeBuckets[task.type] = new Set();
      }
      typeBuckets[task.type].add(task);
    });

    Object.entries(typeBuckets).forEach(([type, tasksSet]) => {
      const buckets: Dictionary<Set<InitialTask<any>>> = {};
      tasksSet.forEach(task => {
        const refId = task.refId || '';
        if (!(refId in buckets)) {
          buckets[refId] = new Set();
        }
        buckets[refId].add(task);
      });

      const flatTasks: Task[] = [];
      while (flatTasks.length < tasksSet.size) {
        Object.keys(buckets).forEach(ref => {
          for (const task of buckets[ref]) {
            flatTasks.push(task as Task);
            buckets[ref].delete(task);
            break;
          }
        });
      }

      flatTasks.forEach((task, i) => {
        const placement = i / flatTasks.length;
        const prefix = placement.toString(36).substring(2, 6);
        task.taskId = task.taskId || this.taskID(task, prefix);
      });
    });
  }

  async chunkUpdate(ref: admin.database.Reference, tasks: InitialTask[]) {
    for (const chunk of chunkArray(tasks, 100)) {
      const tasksChunk: {[key: string]: any} = {};
      chunk.forEach(task => (tasksChunk[task.taskId] = Object.assign({time: Date.now()}, task)));
      await ref.update(tasksChunk);
    }
  }

  async logNewJobs(tasks: InitialTask[]) {
    const newTasks = tasks.filter(t => !t.jobId);

    // Make all jobs with the same tracker the same jobId
    const newTrackers: Dictionary<InitialTask[]> = {};
    const noTrackers: InitialTask[] = [];
    for (const task of newTasks) {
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
    const jobsToCreate: InitialTask[] = Array.from(noTrackers);
    const trackerTasks: InitialTask[][] = Object.values(newTrackers) as any;
    for (const tasks of trackerTasks) {
      const task = cloneDeep(tasks[0]);
      task.dates.start = tasks.map(t => t.dates.start).sort()[0];
      task.dates.end = tasks.map(t => t.dates.end).sort()[tasks.length - 1];
      jobsToCreate.push(task);
    }

    // Actually create the jobs
    if (jobsToCreate.length > 0) {
      const now = mysqlDate(new Date());
      const jobs = jobsToCreate.map(t => ({
        date: now,
        collection: t.collection || null,
        refId: t.refId,
        start: t.dates.start,
        end: t.dates.end,
        type: t.type,
        subType: t.subType || null,
        query: t.query ? JSON.stringify(t.query) : null,
        tracker: t.tracker,
      }));
      const log = await SystemLogsService.log('jobs', jobs, 30000);
      let insertId = log.insertId as number;
      // First add jobId to noTrackers tasks
      for (const task of noTrackers) {
        task.jobId = insertId ? insertId++ : 0;
      }
      // First add jobId to noTrackers tasks
      for (const tasks of trackerTasks) {
        const jobId = insertId ? insertId++ : 0;
        for (const task of tasks) {
          task.jobId = jobId;
        }
      }
    }
  }

  isValidTask(task: InitialTask<any>) {
    // If a task object, by any chance have ANY `undefined` property, no tasks will be created for everyone.
    const isValid = Object.values(task.query || {}).every(v => v !== undefined);
    if (!isValid) {
      console.error('Invalid Task', task);
    }
    return isValid;
  }

  static getTaskMeta(task: InitialTask<any>) {
    return {type: task.type, subType: task.subType, priority: task.priority};
  }

  // Do not update all tasks at once: Error: trigger_payload_too_large
  async create(allTasks: InitialTask<any>[], isNewTasks = false, track = true) {
    console.log('Creating', allTasks.length, 'tasks');

    const tasks = allTasks.filter(this.isValidTask.bind(this));

    if (tasks.length === 0) {
      return 0;
    }

    // Convert all date objects to a string
    tasks.forEach(task => {
      task.dates = dateRangeToStringRange(task.dates);
    });

    // log new jobs if any
    await this.logNewJobs(tasks);

    if (track) {
      if (isNewTasks) {
        console.log('Updating tracker for new tasks');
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
        console.log('Running individual tracker transactions');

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
            return retry(update);
          })
        );
      }
    }

    console.log('Setting task IDs');
    this.setTasksIds(tasks);
    console.log('adding metrics');
    tasks.forEach(task => {
      const taskMeta = Tasker.getTaskMeta(task);
      task.taskCreationTime = task.taskCreationTime ?? Date.now();
      if (isNewTasks) {
        task.jobCreationTime = task.jobCreationTime ?? task.taskCreationTime;
        this.monitor.pendingJobsUpDownCounter.add(1, taskMeta);
      }
      // this.pendingTasksUpDownCounter.add(1, taskMeta);
      const chance = shouldReport();
      if (chance) {
        this.monitor.taskerEnqueudTasksCounter.add(1 / chance, taskMeta);
      }
    });

    console.log('Creating chunks');
    await this.chunkUpdate(this.queueRef, tasks);

    return tasks.length;
  }

  async removeTimedoutRuns() {
    // First validate that there are indeed running tasks
    const runSnapshot = await this.runRef.once('value');
    if (!runSnapshot.exists()) {
      return;
    }

    const run: {[key: string]: Task} = runSnapshot.val();

    const promises: Promise<any>[] = Object.keys(run).map(k => {
      const task = run[k];
      const multiplier = task.startedRunning ? 1 : 2;

      if (Date.now() - task.time > 10 * 60 * 1000 * multiplier) {
        // 9 Minutes is the maximum for cloud functions
        task.failed = (task.failed ? task.failed : 0) + 1;
        if (!task.errors) {
          task.errors = [];
        }
        task.errors.unshift('Timeout');

        return Promise.all([this.failedRef.child(k).set(task), this.runRef.child(k).remove()]);
      }

      return Promise.resolve();
    });

    return Promise.all(promises);
  }

  async resetFailedTasks(req: express.Request, res: express.Response) {
    await this.addRunsFromFailed(true, req.query.type as string);
    res.json({message: 'Successfully reset failed tasks'});
  }

  async resetTasker(req: express.Request, res: express.Response) {
    await Promise.all([this.unrecoverableRef.remove(), this.failedRef.remove(), this.queueRef.remove()]);

    res.json({message: 'Successfully removed all tasks'});
  }

  private static queueMeasured = false;
  static async gaugeQueue() {
    if (Tasker.queueMeasured) {
      console.log('queue already measured');
      return;
    }
    Tasker.queueMeasured = true;

    async function* iterateTasks(queue: Reference, limit = 10): AsyncGenerator<Task, void, unknown> {
      let lastKey: string | null = null;

      while (true) {
        let query = queue.orderByKey().limitToFirst(limit);

        if (lastKey) {
          query = query.startAfter(lastKey);
        }

        const snapshot = await query.once('value');
        let batchEmpty = true;

        const tasksToYield: Task[] = [];

        snapshot.forEach(childSnapshot => {
          batchEmpty = false;
          lastKey = childSnapshot.key; // Update lastKey to the last one in this batch
          // Preparing each task to yield
          const task: Task = {
            id: childSnapshot.key,
            ...childSnapshot.val(),
          };
          tasksToYield.push(task);
        });

        // If the batch was empty, we've reached the end of the queue
        if (batchEmpty) {
          return;
        }

        // Yielding tasks outside of the forEach loop
        for (const task of tasksToYield) {
          yield task;
        }
      }
    }
    const now = Date.now();

    const {meter, shutdown} = Tasker.createOrGetMeter(500);
    const queueSizeGauge = meter.createObservableGauge('tasker_queue_size');
    const retriesMeter = meter.createHistogram('tasker_retries', {valueType: ValueType.INT});

    // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
    const timeInQueueCounter = meter.createHistogram('tasker_time_in_queue_s', {
      unit: 'm',
    });
    type Counters = {
      timeInQueueCounter: Histogram;
      retriesMeter?: Histogram;
      queueSizeGauge: ObservableGauge;
    };

    const queue = admin.database(taskerApp).ref().child('tasks').child('queue');
    await measure('queue', queue, {
      timeInQueueCounter,
      retriesMeter,
      queueSizeGauge,
    });

    const runQueueSizeGauge = meter.createObservableGauge('tasker_run_queue_size');

    // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
    const timeInRunQueueCounter = meter.createHistogram('tasker_time_in_run_queue_s', {
      unit: 'm',
    });

    const run = admin.database(taskerApp).ref().child('tasks').child('run');
    console.log('measuring run queue');
    await measure('run', run, {
      timeInQueueCounter: timeInRunQueueCounter,
      queueSizeGauge: runQueueSizeGauge,
    });

    await wait(5000);
    shutdown();

    Tasker.queueMeasured = false;

    async function measure(name: string, queue: Reference, counters: Counters) {
      console.log(`in ${name} measure`);
      let count = 0;
      for await (const val of iterateTasks(queue, 1500)) {
        if (!val) {
          break;
        }
        count++;
        const waitingTime = now - val.time;
        const meta = {
          ...Tasker.getTaskMeta(val),
          timeGroup: waitingTime < 5 * 60000 ? '0-5' : waitingTime < 10 * 60000 ? '5-10' : '10+',
          tries: val.tries || 0 < 5 ? val.tries : val.tries || 0 < 10 ? '5-10' : '10+',
        };
        if (shouldReport()) {
          counters.timeInQueueCounter.record(waitingTime / 1000 / 60, meta);
        }
        counters.retriesMeter?.record(val.tries ?? 0, meta);
      }
      console.log(`${name} - count: ${count}`);
      let reported = false;
      return new Promise(resolve => {
        const cb = async (o: any) => {
          counters.queueSizeGauge.removeCallback(cb);

          if (reported) {
            console.log('already reported');
            return;
          }
          reported = true;
          console.log(`in gauge sanpshot`);
          const numRecords = count;
          o.observe(numRecords);
          console.log(`out gauge sanpshot, resolving`);
          resolve(null);
        };
        counters.queueSizeGauge.addCallback(cb);
      });
    }
  }

  static async shutdown() {
    for (const app of admin.apps) {
      console.log('deleting app ', app?.name);
      await app?.delete();
    }
  }
  async cronCreateTasks(
    overrideOffset = false,
    type?: string,
    subType?: string,
    days?: number,
    from?: string,
    refId?: string,
    isUsage?: boolean,
    except?: string[]
  ) {
    const timeOffset = overrideOffset ? null : dayOffset(new Date().getHours());
    console.log('Creating tasks at offset', timeOffset);

    // If there is timeOffset, we run only the runners of the 10 minutes window of the hour
    const currentMinute = new Date().getMinutes();
    const currentTenMinutesWindow = Math.floor(currentMinute / 10); // 0-5
    let runners = this.runners.filter(
      (runner, index) =>
        (!type && (timeOffset === null || index % 6 === currentTenMinutesWindow)) || runner.type === type
    );

    if (except && except.length > 0) {
      runners = runners.filter(task => except.indexOf(task.type) === -1);
    }
    if (runners.length === 0) {
      throw new ServerError('No runner of this type exists');
    }

    console.log('Getting active organizations');
    const activateOrganizations = new Set(await organizationsService.listActiveIds());
    console.log('Active organizations', activateOrganizations.size);

    const groupedTasks = [];

    for (const runner of runners) {
      console.log('Start getting tasks for', runner.type);
      const now = Date.now();
      const runnerTasks = await runner.getTasks(timeOffset, activateOrganizations, days, from, subType, refId, isUsage);
      groupedTasks.push(runnerTasks);
      console.log(runner.type, (Date.now() - now) / 1000, runnerTasks.length, currentTotalMemory());
    }

    const allTasks = flatArrayList(groupedTasks);
    let tasks = allTasks.filter(task => !subType || task.subType === subType);
    if (allTasks.length > 0 && tasks.length === 0) {
      throw new ServerError('No tasks with this subType exists');
    }
    if (refId) {
      console.log('Filtering by refId', refId);
      tasks = tasks.filter(task => task.refId === refId);
    }

    const taskTypes: Dictionary<number> = {};
    tasks.forEach(task => {
      const t = task.type + '_' + task.subType;
      if (!(t in taskTypes)) {
        taskTypes[t] = 0;
      }
      taskTypes[t] += 1;
    });

    console.log('Creating', taskTypes);

    return this.create(tasks, true);
  }

  async manualCronCreateTasks(req: express.Request, res: express.Response) {
    const type = req.query.type || undefined;
    const subType = req.query.subType || undefined;
    const days = req.query.days ? Number(req.query.days) : undefined;
    const from = req.query.from ? req.query.from : undefined;
    const refId = req.query.refId || undefined;
    const except = ((req.query.except as string) || '').split(',');
    const isUsage = !('noUsage' in req.query) || !refId;

    const tasksNumber = await this.cronCreateTasks(
      true,
      type as string,
      subType as string,
      days,
      from as string,
      refId as string,
      isUsage,
      except
    );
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
      memory: '4GB',
      maxInstances: 150,
    };

    const onRunOpts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '4GB',
      maxInstances: 350,
    };

    const cronOpts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '4GB',
      maxInstances: 1,
    };

    const runFromQueueOpts: functions.RuntimeOptions = {
      timeoutSeconds: 60,
      memory: '4GB',
      maxInstances: 1,
    };

    const gaugeQueueOpts: functions.RuntimeOptions = {
      timeoutSeconds: 60 * 3,
      memory: '1GB',
      maxInstances: 1,
    };

    const onRunFinishOpts: functions.RuntimeOptions = {
      memory: '2GB',
    };

    const runTasks = () => this.addRunsFromQueue();

    return {
      resetFailed: functions.runWith(opts).https.onRequest(this.resetFailedTasks.bind(this) as any),
      reset: functions.https.onRequest(this.resetTasker.bind(this) as any),
      cronRemoveTimedoutRuns: functions.pubsub
        .schedule('every 5 minutes')
        .timeZone('Europe/London')
        .onRun(this.removeTimedoutRuns.bind(this)),

      onQueueCreate: functions.database.instance(RTDBInstance).ref('tasks/queue').onCreate(runTasks),
      cronRunFromQueue: functions
        .runWith(runFromQueueOpts)
        .pubsub.schedule('* * * * *')
        .timeZone('Europe/London')
        .onRun(() => this.addRunsForever()),
      onRunsFinish: functions
        .runWith(onRunFinishOpts)
        .database.instance(RTDBInstance)
        .ref('tasks/run')
        .onDelete(runTasks),

      cron: functions
        .runWith(cronOpts)
        .pubsub.schedule('*/10 * * * *')
        .timeZone('Europe/London')
        .onRun(() => this.cronCreateTasks()),
      manualCreate: functions.runWith(opts).https.onRequest(this.exportManualCreateApp()),

      monitorCron: functions
        .runWith(gaugeQueueOpts)
        .pubsub.schedule('*/3 * * * *')
        .timeZone('Europe/London')
        .onRun(Tasker.gaugeQueue),

      onRun: functions
        .runWith(onRunOpts)
        .database.instance(RTDBInstance)
        .ref('tasks/run/{taskId}')
        .onCreate(this.onRun.bind(this)),
      onRunFinish: functions
        .runWith(onRunFinishOpts)
        .database.instance(RTDBInstance)
        .ref('tasks/run/{taskId}')
        .onDelete(this.onRunFinished.bind(this)),
    };
  }

  async removeTaskerChild(childRef: admin.database.Reference) {
    console.log('removeTaskerChild', childRef.key);

    try {
      await childRef.remove();
    } catch (e) {
      const maxLen = 50000;
      const childValue = await childRef.orderByKey().limitToFirst(maxLen).once('value');
      const children = Object.keys(childValue.val());
      for (const chunk of chunkArray(children, 1000)) {
        await Promise.all(chunk.map(k => this.removeTaskerChild(childRef.child(k))));
      }
      if (children.length === maxLen) {
        await this.removeTaskerChild(childRef);
      }
    }
  }

  async removeTasker() {
    await this.removeTaskerChild(this.failedRef);
    await this.removeTaskerChild(this.queueRef);
    await this.removeTaskerChild(this.runRef);
    await this.removeTaskerChild(this.trackerRef);
    await this.removeTaskerChild(this.unrecoverableRef);

    // await this.removeTaskerChild(this.counterRef);
    // await this.removeTaskerChild(this.tasksRef);
  }

  async taskFromLog(jobId: number, taskId?: number, orgId?: string): Promise<InitialTask> {
    const jobs = await sql.query('SELECT * FROM `pma-meta`.`jobs` WHERE `id` = ' + jobId);
    const job = jobs[0];
    let jobTask: any = {
      collection: job.collection,
      refId: job.refId,
      type: job.type,
      subType: job.subType,
      dates: {
        start: new Date(job.start),
        end: new Date(job.end),
        exclusive: false,
      },
      query: JSON.parse(job.query),
      tracker: job.tracker,
      priority: true,
    };

    if (taskId) {
      const tasks = await sql.query('SELECT * FROM `pma-meta`.`jobs_tasks` WHERE `id` = ' + taskId);
      const task = tasks[0];
      if (task.auxiliary) {
        jobTask.auxiliary = JSON.parse(task.auxiliary);
      }
      if (task.type === 'db') {
        jobTask = {
          type: 'db',
          dates: jobTask.dates,
          priority: true,
          jobId: 0,
          query: jobTask,
          tracker: jobTask.tracker + '/db',
        };

        if (orgId) {
          jobTask.refId = orgId;
          jobTask.collection = 'organizations';
        }
      }
      jobTask.type = task.type;
    }

    console.log(jobTask);
    return jobTask;
  }

  private getRunner(type: string): TaskManager {
    if (!(type in this.runnersByType)) {
      throw new UnrecoverableError('No runner for task type - ' + type);
    }

    return this.runnersByType[type];
  }
}
