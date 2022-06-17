import {QueueEmptyError, Scheduler, Task} from './scheduler';
import {setupFirebaseTestEnvironment} from '../firebase.extend-spec';
import {v4 as uuid} from 'uuid';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';
import {FirebaseFirestore} from '@firebase/firestore-types';



const MOCK_DATES = {start: new Date(), end: new Date(), exclusive: false};

describe('Scheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let db: FirebaseDatabase;
  let storage: FirebaseStorage;
  let firestore: FirebaseFirestore;
  beforeAll(async () => {
    db = testEnvironment.database;
    storage = testEnvironment.storage;
    firestore = testEnvironment.firestore;
  });

  class MockSchedulerBase extends Scheduler {
    constructor() {
      super('test', db, firestore, storage);
    }


    async run(task: Task, snapshot: FirebaseFirestore.DocumentSnapshot): Promise<Task[]> {
      return [];
    }
  }

  it('scheduler with a schedule should export a "periodicJobs" function', async () => {
    const scheduler = new MockSchedulerBase();

    const exports = scheduler.exports();

    (expect(exports) as any).toHaveProperty('periodicJobs');
  });

  it('scheduler without a schedule should not export a "periodicJobs" function', async () => {
    const scheduler = new MockSchedulerBase();
    scheduler.schedule = null;

    const exports = scheduler.exports();

    (expect(exports) as any).not.toHaveProperty('periodicJobs');
  });

  it('queueChanged should throw error when empty', async () => {
    const scheduler = new MockSchedulerBase();

    const snapshot: any = await scheduler.queueRef.get();
    const change = scheduler.queueChanged(snapshot);
    await (expect(change) as any).rejects.toEqual(new QueueEmptyError());
  });

  it('preRun should update database management', async () => {
    class MockScheduler extends MockSchedulerBase {
      async preRun(task: Task): Promise<void> {
        const ref = this.manageRef.child(task.refId as string);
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

  it('canRun should stop tasks from running if false', async () => {
    class MockScheduler extends MockSchedulerBase {
      canRun(task: Task) {
        return false;
      }
    }

    const scheduler = new MockScheduler();
    const spy = jest.spyOn(scheduler, 'canRun');

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;
    await scheduler.createTasks([task]);

    const snapshot: any = await scheduler.queueRef.get();
    await scheduler.queueChanged(snapshot);

    expect(spy).toHaveBeenCalled();

    const queueSnapshot = await scheduler.queueRef.get();
    const [t] = Object.values(queueSnapshot.val()) as Task[];
    expect(t.state).toBeUndefined();
  });

  const createTask = async (scheduler: Scheduler, props = {}): Promise<[string, Task]> => {
    const task: Task = {refId: '123', tracker: uuid(), dates: MOCK_DATES, ...props} as any;
    await scheduler.createTasks([task]);

    const snapshot: any = await scheduler.queueRef.get();
    await scheduler.queueChanged(snapshot);

    const queueSnapshot = await scheduler.queueRef.get();
    const [[taskId, t]] = Object.entries(queueSnapshot.val()) as [string, Task][];

    return [taskId, t];
  };

  it('queueChanged should change task status to "running"', async () => {
    const scheduler = new MockSchedulerBase();

    const [_, t] = await createTask(scheduler);
    expect(t.state).toEqual('running');
  });

  const stateUpdate = async (scheduler: Scheduler, taskId: string, task: Task) => {
    const change = {after: {val: () => task.state}} as any;
    const context = {params: {taskId}} as any;
    await scheduler.stateUpdate(change, context);
  };

  it('"running" task with error, should move to "failed"', async () => {
    class MockScheduler extends MockSchedulerBase {
      async run(task: Task, snapshot: FirebaseFirestore.DocumentSnapshot): Promise<Task[]> {
        throw new Error('test error');
      }
    }

    const scheduler = new MockScheduler();
    const [taskId, t] = await createTask(scheduler);

    const spy = jest.spyOn(scheduler, 'wrapRun');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const queueSnapshot2 = await scheduler.queueRef.get();
    const [t2] = Object.values(queueSnapshot2.val()) as Task[];
    expect(t2.state).toEqual('failed');
    expect(t2.lastError).toEqual('test error');
  });

  it('"running" task should move to "done"', async () => {
    const scheduler = new MockSchedulerBase();
    const [taskId, t] = await createTask(scheduler);

    const spy = jest.spyOn(scheduler, 'wrapRun');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const queueSnapshot2 = await scheduler.queueRef.get();
    const [t2] = Object.values(queueSnapshot2.val()) as Task[];
    expect(t2.state).toEqual('done');
  });

  it('Finished "postRun" task should have tracker not existing', async () => {
    const scheduler = new MockSchedulerBase();
    const [taskId, t] = await createTask(scheduler, {state: 'done'});

    const trackerRef = scheduler.trackerRef.child(t.tracker as string);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const spy = jest.spyOn(scheduler, 'wrapPostRun');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.exists()).toEqual(false);
  });

  it('"done" task should be removed', async () => {
    const scheduler = new MockSchedulerBase();
    const [taskId, t] = await createTask(scheduler, {state: 'done'});

    const spy = jest.spyOn(scheduler, 'wrapPostRun');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const queueSnapshot2 = await scheduler.queueRef.get();
    expect(queueSnapshot2.exists()).toBeFalsy();
  });

  it('"failed" task (1st time) should update failed counter and move to queue', async () => {
    const scheduler = new MockSchedulerBase();
    const [taskId, t] = await createTask(scheduler, {state: 'failed', lastError: 'last error'});

    const spy = jest.spyOn(scheduler, 'wrapFailed');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const queueSnapshot2 = await scheduler.queueRef.get();
    const [t2] = Object.values(queueSnapshot2.val()) as Task[];

    console.log('task', t2);

    expect(t2.state).toEqual(undefined);
    expect(t2.lastError).toEqual(undefined);
    expect(t2.errors).toEqual(['last error']);
    expect(t2.failed).toEqual(1);
  });

  it('"failed" task (3rd time) should update failed counter and move to queue', async () => {
    const scheduler = new MockSchedulerBase();
    const [taskId, t] = await createTask(scheduler, {state: 'failed', failed: 2, lastError: ''});

    const spy = jest.spyOn(scheduler, 'wrapFailed');
    await stateUpdate(scheduler, taskId, t);
    expect(spy).toHaveBeenCalled();

    const queueSnapshot2 = await scheduler.queueRef.get();
    const [t2] = Object.values(queueSnapshot2.val()) as Task[];

    expect(t2.state).toEqual('done');
  });

});
