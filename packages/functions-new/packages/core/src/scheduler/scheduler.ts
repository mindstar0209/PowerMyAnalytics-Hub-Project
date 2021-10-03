import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {admin} from '../firebase';
import {UnrecoverableError} from '../../../../../functions/src/utils/errors/errors';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {ComplexDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {currentTotalMemory} from '../../../../../functions/src/utils/inspect/memory';

export abstract class Scheduler {
  period = 60; // minutes between creating new tasks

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

  async periodicTasks(): Promise<Task[]> {
    return [];
  }

  protected memoryLog(name: string) {
    console.log('[Memory]', name, currentTotalMemory());
  }

  async wrapRun(task: Task) {
    const snapshot: DocumentSnapshot = await admin.firestore().collection(task.collection).doc(task.refId).get();
    if (!snapshot.exists) {
      throw new UnrecoverableError('Reference for task doesn\'t exist');
    }
    // TODO
    this.memoryLog('Before "run"');
    let tasks: Task[] = [];
    try {
      tasks = await this.run(task, snapshot);
    } catch (e) {
      // TODO update failed counter, change status to "run"
      console.error(e);
    }
    // TODO create tasks
  }
}

/**
 Every "scheduler" has a "queue" and a "tracker"
 CanRun + PreRun should work mostly locally.
 Every minute, a function should be ran, check what's in queue, and wait for queue to be changed.
 - Every time a task changes status from "running" to "done" to "queued", spin another task!
 **/


