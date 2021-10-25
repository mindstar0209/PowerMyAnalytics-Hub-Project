import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {admin, functions} from '../firebase';
import {UnrecoverableError} from '../../../../../functions/src/utils/errors/errors';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {currentTotalMemory} from '../../../../../functions/src/utils/inspect/memory';
import {dateRangeToStringRange, dayOffset, mysqlDate, toShortISO} from '../../../../../shared/utils/date/date';
import {organizationsService, sql} from '../../../../../functions/src/services';
import {chunkArray} from '../../../../../functions/src/utils/chunk-array/chunk-array';
import {retry} from '../../../../../functions/src/utils/retry/retry';
import {SystemLogEntry, SystemLogsService} from '../../../../../functions/src/services/system-logs/system-logs.service';
import {cloneDeep} from 'lodash';
// @ts-ignore
import * as uuid from 'uuid/v4';
import {DataSnapshot} from 'firebase-functions/lib/providers/database';
import {Change, EventContext} from 'firebase-functions';


export abstract class Scheduler {
  period = 60; // minutes between creating new tasks

  readonly ref: admin.database.Reference = admin.database().ref().child('scheduler').child(this.path);
  readonly queueRef: admin.database.Reference = this.ref.child('queue');
  readonly trackerRef: admin.database.Reference = this.ref.child('tracker');
  readonly manageRef: admin.database.Reference = this.ref.child('management');

  protected constructor(public path: string) {
  }

  // Can we currently run a given task?
  canRun(task: Task, management: Dictionary<number>): boolean {
    return true;
  }

  localPreRun(task: Task, management: Dictionary, isRunning = false): void {
  }

  // What should happen before a task is executed, to lock other tasks from getting in
  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
  }

  abstract run(task: Task, snapshot: DocumentSnapshot): Promise<Task[]>;

  // What should happen after a task is executed, to free other tasks from getting in
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null): Promise<Task[]> {
    // Delete the current task, and run the following additional tasks
    return [];
  }

  async periodicTasks(timeOffset: number | null, organizations: Set<string>): Promise<Task[]> {
    return [];
  }

  protected memoryLog(name: string) {
    console.log('[Memory]', name, currentTotalMemory());
  }

  async getTaskEntity(task: Task): Promise<DocumentSnapshot> {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get()
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }
    return snapshot;
  }

  async wrapRun(task: Task, taskRef: admin.database.Reference) {
    const snapshot: DocumentSnapshot = await this.getTaskEntity(task);

    const startTime = Date.now();
    const log = await SystemLogsService.log('jobs_tasks', {
      jobId: task.jobId || null,
      date: mysqlDate(new Date(startTime)),
      type: task.type,
      start: toShortISO(task.dates.start),
      end: toShortISO(task.dates.end),
      auxiliary: task.auxiliary ? JSON.stringify(task.auxiliary) : null
    });

    let updatePayload: Dictionary = {};

    this.memoryLog('Before "run"');
    try {
      const tasks = await this.run(task, snapshot);
      updatePayload.extraTasks = tasks.length;
      await this.createTasks(tasks);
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

  async wrapFailed(task: Task, taskRef: admin.database.Reference) {
    const counter = (task.failed || 0) + 1;
    if (counter >= 3) {
      await this.updateTaskJob(task, {
        finishDate: mysqlDate(new Date()),
        error: task.lastError || 'Unknown'
      });

      return taskRef.update({state: 'done'}); // Runs post-run, then deletes the failed task
    }

    const errors = task.errors || [];
    errors.unshift(task.lastError || '');

    return taskRef.update({
      state: null,
      lastError: null,
      errors,
      failed: counter
    });
  }

  updateTaskJob(task: Task, update: Dictionary) {
    const jobLogEntry = new SystemLogEntry(sql, 'jobs');
    jobLogEntry.insertId = task.jobId;
    return jobLogEntry.update(update);
  }

  async wrapPostRun(task: Task) {
    let tracker;
    if (task.tracker) {
      const trackerRef = this.trackerRef.child(task.tracker);
      const update = () => trackerRef.transaction(value => {
        tracker = (!value || value === 0) ? null : value;
        return tracker;
      });
      await retry(update);
    }

    // TODO update job log, job time if this is done?


    const tasks = await this.postRun(task, this.manageRef.child(task.type), tracker);

    // If tracker is empty, and no more tasks are needed, the job is complete
    if (!tracker && tasks.length === 0) {
      await this.updateTaskJob(task, {finishDate: mysqlDate(new Date())});
    }

    return this.createTasks(tasks);

  }

  async stateUpdate(change: Change<DataSnapshot>, context: EventContext) {
    const afterVal = change.after.val() as Task['state'];
    if (!afterVal) {
      return;
    }

    const taskRef = this.queueRef.child(context.params.taskId);
    const taskSnapshot = await taskRef.get()
    if (!taskSnapshot.exists) {
      throw new UnrecoverableError('Task doesn\'t exist');
    }
    const task = taskSnapshot.val();

    switch (afterVal) {
      case 'running':
        return this.wrapRun(task, taskRef);
      case 'failed':
        return this.wrapFailed(task, taskRef);
      case 'done':
        return this.wrapPostRun(task);
      default:
        throw new Error('unknown state')
    }
  }

  /** Base implementation **/

  async addPeriodicTasks(overrideOffset = false) {
    const timeOffset = overrideOffset ? null : dayOffset(new Date().getHours());
    console.log('Creating tasks at offset', timeOffset);

    const activateOrganizations = new Set(await organizationsService.listActiveIds());

    const tasks = await this.periodicTasks(timeOffset, activateOrganizations);

    return this.createTasks(tasks.filter(this.isValidTask.bind(this), true));
  }

  isValidTask(task: InitialTask<any>) {
    // If a task object, by any chance have ANY `undefined` property, no tasks will be created for everyone.
    const isValid = Object.values(task.query || {}).every(v => v !== undefined);
    if (!isValid) {
      console.error('Invalid Task', task);
    }
    return isValid;
  }

  async trackTasks(tasks: InitialTask<any>[], isNewTasks: boolean) {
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
      await Promise.all(chunks.map(chunk => {
        const chunkTrackers: Dictionary<number> = {};
        chunk.forEach(t => chunkTrackers[t] = trackers[t]);
        return this.trackerRef.update(chunkTrackers);
      }));
    } else {
      console.log('Running individual tracker transactions');

      const toUpdate: Dictionary<number> = {};
      tasks.forEach(task => {
        if (task.tracker) {
          toUpdate[task.tracker] = (toUpdate[task.tracker] || 0) + 1;
        }
      });
      await Promise.all(Object.entries(toUpdate).map(async ([k, v]) => {
        const trackerRef = this.trackerRef.child(k);
        const update = () => trackerRef.transaction(value => (value || 0) + v);
        return retry(update);
      }));
    }
  }

  async chunkUpdate(ref: admin.database.Reference, tasks: InitialTask[]) {
    for (const chunk of chunkArray(tasks, 100)) {
      const tasksChunk: { [key: string]: any } = {};
      chunk.forEach(task => tasksChunk[uuid()] = Object.assign({time: Date.now()}, task));
      await ref.update(tasksChunk);
    }
  }

  async createTasks(tasks: InitialTask<any>[], isNewTasks = false, track = true) {
    console.log('Creating', tasks.length, 'tasks');

    if (tasks.length === 0) {
      return 0;
    }

    // Convert all date objects to a string
    tasks.forEach(task => task.dates = dateRangeToStringRange(task.dates));

    // log new jobs if any
    await this.logNewJobs(tasks);

    if (track) {
      await this.trackTasks(tasks, isNewTasks);
    }

    console.log('Creating chunks');
    await this.chunkUpdate(this.queueRef, tasks);

    return tasks.length;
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
        tracker: t.tracker
      }));
      const log = await SystemLogsService.log('jobs', jobs);
      let insertId = log.insertId as number;
      // First add jobId to noTrackers tasks
      for (const task of noTrackers) {
        task.jobId = insertId++;
      }
      // First add jobId to noTrackers tasks
      for (const tasks of trackerTasks) {
        const jobId = insertId++;
        for (const task of tasks) {
          task.jobId = jobId;
        }
      }
    }
  }

  async manageQueue() {
    let lock = false; // Lock to prevent simultaneous updates when queue changes
    this.queueRef.on('value', async (snapshot) => {
      if (lock) {
        return;
      }
      lock = true;

      if (!snapshot.exists()) {
        // TODO make sure this kills the function
        throw new Error('Queue is empty');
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
          update[`${k}.state`] = 'failed';
          update[`${k}.lastError`] = 'Timeout';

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

        const canRun = await this.canRun(task, management);
        if (canRun) {
          runningTasksCount++;
          this.localPreRun(task, management);
          await this.preRun(task, this.manageRef);
          // Initiate task running
          update[`${k}.state`] = 'running';
          update[`${k}.time`] = Date.now();
        }
      }

      // Batch update all tasks to be running
      if (Object.keys(update).length > 0) {
        await this.queueRef.update(update);
      }
      lock = false;
    });
  }

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '4GB',
      maxInstances: 150
    };

    return {
      periodicTasks: functions.runWith(opts).pubsub.schedule('0 * * * *').onRun(() => this.addPeriodicTasks()),
      manageQueue: functions.pubsub.schedule('* * * * *').onRun(() => this.manageQueue()),
      stateUpdate: functions.runWith(opts).database.ref(this.queueRef.ref + '/{taskId}/state').onUpdate(this.stateUpdate.bind(this)),
    }
  }
}


