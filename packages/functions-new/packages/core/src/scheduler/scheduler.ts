import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {admin} from '../firebase';

export abstract class Scheduler {
  period = 60; // minutes between creating new tasks

  protected constructor(public path: string) {
  }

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

  async periodicTasks(): Promise<Task[]> {
    return [];
  }
}

/**
 Every "scheduler" has a "queue" and a "tracker"
 CanRun + PreRun should work mostly locally.
 Every minute, a function should be ran, check what's in queue, and wait for queue to be changed.
 - Every time a task changes status from "running" to "done" to "queued", spin another task!
 **/


