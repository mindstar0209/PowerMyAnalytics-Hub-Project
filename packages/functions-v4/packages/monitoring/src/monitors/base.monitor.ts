import {Job, Task} from '@pma-functions/core/src/scheduler/scheduler';

export abstract class Monitor {
  abstract types: string[];

  constructor() {}

  abstract monitor(task: Task): Promise<Task[]>;

  abstract periodicJobs(minute: number): Promise<Job[]>;
}
