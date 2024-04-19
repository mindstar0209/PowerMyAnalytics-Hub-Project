import {Scheduler, Task, TaskLike} from './scheduler';
import {setupFirebaseTestEnvironment} from '../firebase.extend-spec';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {TryAgainSoonError, TryAgainSoonResetAuxiliaryError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';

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

    async enqueueTasks(tasks: TaskLike[]) {
      return 0;
    }
  }

  it('scheduler with a schedule should export a "periodicJobs" function', async () => {
    const scheduler = new MockSchedulerBase();

    const exports = scheduler.exports();

    (expect(exports) as any).toHaveProperty('schedule');
  });

  it('scheduler without a schedule should not export a "periodicJobs" function', async () => {
    const scheduler = new MockSchedulerBase();
    scheduler.schedule = null;

    const exports = scheduler.exports();

    (expect(exports) as any).not.toHaveProperty('schedule');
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

  it('canRun should run after 60 sec if false', async () => {
    class MockScheduler extends MockSchedulerBase {
      async canRun(task: Task) {
        return false;
      }
    }

    const scheduler = new MockScheduler();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;

    await scheduler.wrapRun(task);

    expect(task.scheduleDelaySeconds).toEqual(60);
  });

  it('canRun should override default time interval, if false', async () => {
    class MockScheduler extends MockSchedulerBase {
      async canRun(task: Task) {
        return false;
      }
    }

    const scheduler = new MockScheduler();

    const task: Task = {refId: '123', dates: MOCK_DATES, scheduleDelaySeconds: 50} as any;

    await scheduler.wrapRun(task);

    expect(task.scheduleDelaySeconds).toEqual(50);
  });

  it('Finished "postRun" task should have tracker not existing', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, tracker: '123-tracker'} as any;
    await scheduler.trackTasks([task], true);

    const trackerRef = scheduler.ref.child(task.tracker!);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const spy = jest.spyOn(scheduler, 'successPostRun');
    await scheduler.wrapRun(task);
    expect(spy).toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.exists()).toEqual(false);
  });

  it('Finished with error task should not update tracker', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, tracker: '123-tracker'} as any;
    await scheduler.trackTasks([task], true);

    const trackerRef = scheduler.ref.child(task.tracker!);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new UnrecoverableError();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.val()).toEqual(1);
  });


  it('Finished "postRun" task with extras should have tracker increased', async () => {
    const scheduler = new MockSchedulerBase();
    jest.spyOn(scheduler, 'run').mockImplementation(() => Promise.resolve([task, task, task]));

    const task: Task = {refId: '123', dates: MOCK_DATES, tracker: '123-tracker'} as any;
    await scheduler.trackTasks([task], true);

    const trackerRef = scheduler.ref.child(task.tracker!);
    const trackerSnap1 = await trackerRef.get();
    expect(trackerSnap1.val()).toEqual(1);

    const spy = jest.spyOn(scheduler, 'successPostRun');
    await scheduler.wrapRun(task);
    expect(spy).toHaveBeenCalled();

    const trackerSnap2 = await trackerRef.get();
    expect(trackerSnap2.val()).toEqual(3);
  });


  it('Should rethrow when try again soon error', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new TryAgainSoonError();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    try {
      await scheduler.wrapRun(task);
      expect('should throw an error').toEqual(false);
    } catch (error) {
      expect(error).toBeInstanceOf(TryAgainSoonError);
    }

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();
  });

  it('Should reset job when try again soon reset auxiliary error', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new TryAgainSoonResetAuxiliaryError();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).toHaveBeenCalled();
  });

  it('Should not reset job when resets maxed out', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, resets: Scheduler.RESET_TOLERANCE - 1} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new TryAgainSoonResetAuxiliaryError();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();
  });

  it('Should not retry job when permanent error', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new httpErrors.BadRequest();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();
  });

  it('Should retry job when error', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new Error();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).toHaveBeenCalled();
  });

  it('Should not retry job when failed maxed out', async () => {
    const scheduler = new MockSchedulerBase();

    const task: Task = {refId: '123', dates: MOCK_DATES, failed: Scheduler.FAILED_TOLERANCE - 1} as any;

    const runSpy = jest.spyOn(scheduler, 'run').mockImplementation(() => {
      throw new Error();
    });
    const failurePostRunSpy = jest.spyOn(scheduler, 'failurePostRun');
    const createTasksSpy = jest.spyOn(scheduler, 'createTasks');

    await scheduler.wrapRun(task);

    expect(runSpy).toHaveBeenCalled();
    expect(failurePostRunSpy).toHaveBeenCalled();
    expect(createTasksSpy).not.toHaveBeenCalled();
  });
});
