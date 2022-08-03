import {Job, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Bucket} from '@google-cloud/storage';

export abstract class Monitor {
  abstract types: string[];

  constructor(protected bucket: Bucket) {}

  abstract monitor(task: Task): Promise<Task[]>;

  abstract periodicJobs(minute: number): Promise<Job[]>;
}
