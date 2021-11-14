// import {Scheduler} from './scheduler';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat';
import {RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import {Scheduler} from './scheduler';
import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';


const MOCK_DATES = {start: new Date(), end: new Date(), exclusive: false};

describe('Scheduler', () => {
  let env: RulesTestEnvironment;
  let db: firebase.database.Database;
  beforeAll(async () => {
    env = await initializeTestEnvironment({projectId: 'test', database: {host: 'localhost', port: 9000}});
    db = env.unauthenticatedContext().database();
  });

  beforeEach(async () => {
    await env.clearDatabase();
  });

  afterAll(async () => {
    await env.cleanup()
  });

  class MockSchedulerBase extends Scheduler {
    constructor() {
      super('test');
    }

    async logNewJobs(tasks: InitialTask[]) {
      return;
    }

    dbRef() {
      return db.ref().child('scheduler').child(this.path) as any;
    }

    async run(task: Task, snapshot: DocumentSnapshot): Promise<Task[]> {
      return [];
    }
  }

  it('queueChanged should throw error when empty', async () => {
    const scheduler = new MockSchedulerBase();

    const snapshot: any = await scheduler.queueRef.get();
    const change = scheduler.queueChanged(snapshot);
    await expect(change).rejects.toEqual(new Error('Queue is empty'));
  });

  it('preRun should update database management', async () => {
    class MockScheduler extends MockSchedulerBase {
      async preRun(task: Task): Promise<void> {
        const ref = this.manageRef.child(task.refId);
        await ref.set(true);
      }
    }

    const scheduler = new MockScheduler();
    const spy = jest.spyOn(scheduler, 'preRun');

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;
    await scheduler.createTasks([task]);

    const snapshot: any = await scheduler.queueRef.get();
    await scheduler.queueChanged(snapshot); // Should run preRun

    expect(spy).toHaveBeenCalled();

    const managementSnapshot = await scheduler.manageRef.get();
    expect(managementSnapshot.val()).toEqual({'123': true});
  });

});
