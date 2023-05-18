import {Scheduler, Task} from './scheduler';
import {setupFirebaseTestEnvironment} from '../firebase.extend-spec';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';

const MOCK_DATES = {start: new Date(), end: new Date(), exclusive: false};

describe('Scheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let db: FirebaseDatabase;
  let storage: Storage;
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

    async run(task: Task): Promise<Task[]> {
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
    await scheduler.wrapRun(task);

    expect(spy).toHaveBeenCalled();

    const managementSnapshot = await scheduler.manageRef.get();
    expect(managementSnapshot.val()).toEqual({'123': true});
  });

  it('canRun should stop tasks from running if false', async () => {
    class MockScheduler extends MockSchedulerBase {
      async canRun(task: Task) {
        return false;
      }
    }

    const scheduler = new MockScheduler();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;
    expect(scheduler.wrapRun(task)).rejects.toThrow(new TryAgainSoonError());
  });

  it('Finished "postRun" task should have tracker not existing', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, tracker: '123-tracker'} as any;
    await scheduler.trackTasks([task], true);

    const trackerRef = scheduler.ref.child(task.tracker!);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const spy = jest.spyOn(scheduler, 'wrapPostRun');
    await scheduler.wrapRun(task);
    expect(spy).toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.exists()).toEqual(false);
  });

  it('Finished with error task should not create post run task', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, tracker: '123-tracker'} as any;
    await scheduler.trackTasks([task], true);

    const trackerRef = scheduler.ref.child(task.tracker!);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new UnrecoverableError();
    });
    const wrapPostRunSpy = jest.spyOn(scheduler, 'wrapPostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(wrapPostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.exists()).toEqual(false);
  });
});
