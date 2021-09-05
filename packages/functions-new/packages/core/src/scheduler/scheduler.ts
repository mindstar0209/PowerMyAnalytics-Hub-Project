import {admin} from '../../../../../functions/src/firebase';
import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';

export abstract class SchedulerManager {
  // Can we currently run a given task?
  canRun(task: Task, management: Dictionary<number>): boolean {
    return true;
  }

  // What should happen before a task is executed, to lock other tasks from getting in
  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
  }

  abstract run(task: Task): Promise<Task[]>;

  // What should happen after a task is executed, to free other tasks from getting in
  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number | null): Promise<[boolean, InitialTask<any>[]]> {
    // Delete the current task, and run the following additional tasks
    return [true, []];
  }
}

export class Scheduler {
  constructor(public type: string) {
  }
}


/**
 Every "scheduler" has a "queue" and a "tracker"
 CanRun + PreRun should work mostly locally.
 Every minute, a function should be ran, check what's in queue, and wait for queue to be changed.
 - Every time a task changes status from "running" to "done" to "queued", spin another task!
 **/


