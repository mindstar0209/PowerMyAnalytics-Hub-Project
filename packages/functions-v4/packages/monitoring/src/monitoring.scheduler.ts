import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {SchemaMonitor} from './monitors/schema.monitor';
import {DummyDataMonitor} from './monitors/dummy-data.monitor';
import {Monitor} from './monitors/base.monitor';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {Storage} from '@google-cloud/storage';
import {VALID_MEMORY_OPTIONS} from 'firebase-functions';
import {MemoryOption} from 'firebase-functions/v2/options';

export class MonitoringScheduler extends Scheduler {
  schedule = '* * * * *'; // Run every minute

  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '256MB';
  gen2Memory: MemoryOption = '256MiB';

  monitors: Monitor[] = [new SchemaMonitor((<any>this.storage).bucket()), new DummyDataMonitor(this.rtdb)];

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    super('monitoring', rtdb, firestore, storage);
  }

  async run(task: Task): Promise<Task[]> {
    const monitor = this.monitors.find(t => t.types.includes(task.type));
    if (!monitor) {
      throw new Error(`Missing monitor for type '${task.type}'`);
    }

    return monitor.monitor(task);
  }

  currentMinute() {
    return new Date().getMinutes();
  }

  async periodicJobs(): Promise<Job[]> {
    const minute = this.currentMinute();
    const allJobs = await Promise.all(this.monitors.map(monitor => monitor.periodicJobs(minute)));
    return flatArrayList(allJobs);
  }
}
