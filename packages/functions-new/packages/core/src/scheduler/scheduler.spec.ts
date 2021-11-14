import {Scheduler} from './scheduler';
import {InitialTask, Task} from '../../../../../functions/src/background/tasker/tasker';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {DataSnapshot} from 'firebase-functions/lib/providers/database';

const firebaseMock = require('firebase-mock')

const MOCK_DATES = {start: new Date(), end: new Date(), exclusive: false};

// Use emulator for testing https://github.com/firebase/emulators-codelab/blob/master/codelab-final-state/functions/test.js

// TODO create a mock db

describe('Scheduler', () => {
  let mockAuth = new firebaseMock.MockFirebase();
  let mockDatabase = new firebaseMock.MockFirebase();
  // const mockSDK = firebaseMock.MockFirebaseSdk((path: string) => path ? mockDatabase.child(path) : mockDatabase, () => mockAuth);
  // const mockApp = mockSDK.initializeApp();



  class MockSchedulerBase extends Scheduler {
    constructor() {
      super('test');
    }

    async logNewJobs(tasks: InitialTask[]) {
      return;
    }

    dbRef() {
      return mockDatabase.ref;
    }

    async run(task: Task, snapshot: DocumentSnapshot): Promise<Task[]> {
      return [];
    }
  }

  const snapshot = (ref: any) => ({val: () => ref.data, exists: () => ref.data !== null}) as DataSnapshot;

  beforeEach(() => {
    mockDatabase = new firebaseMock.MockFirebase();
    mockDatabase.autoFlush();
    mockAuth = new firebaseMock.MockFirebase();
    mockAuth.autoFlush();
  });

  it('queueChanged should throw error when empty', async () => {
    const scheduler = new MockSchedulerBase();

    const change = scheduler.queueChanged(snapshot(scheduler.queueRef));
    await expect(change).rejects.toEqual(new Error('Queue is empty'));
  });

  it('preRun should update database management', async () => {
    class MockScheduler extends MockSchedulerBase {
      async preRun(task: Task): Promise<void> {
        const dateRef = this.manageRef.child(task.refId);
        await dateRef.set(true);
      }
    }

    const scheduler = new MockScheduler();
    const spy = jest.spyOn(scheduler, 'preRun');

    const task: Task = {refId: '123', dates: MOCK_DATES} as any;
    await scheduler.createTasks([task]);
    await scheduler.queueChanged(snapshot(scheduler.queueRef)); // Should run preRun

    expect(spy).toHaveBeenCalled();

    const ref: any = scheduler.manageRef;
    expect(ref.data).toEqual({'123': true});
  })

  it('test', async () => {
    const fooRef = mockDatabase.ref.child('foo');

    await fooRef.set('bar')
    console.log(fooRef)

    expect(fooRef.data).toEqual('bar');
  });
});
