import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CollectionReference, FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TaskLike} from '@pma-functions/core/src/scheduler/scheduler';
import {Storage} from '@google-cloud/storage';
import {TemplatesScheduler} from '@pma-functions/templates/src/templates.scheduler';

describe('TemplatesScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let db: FirebaseDatabase;
  let storage: Storage;
  let firestore: FirebaseFirestore;

  let collection: CollectionReference;

  beforeAll(async () => {
    db = testEnvironment.database;
    storage = testEnvironment.storage;
    firestore = testEnvironment.firestore;

    collection = testEnvironment.firestore.collection('templates');
  });

  class MockTemplateSchedulerBase extends TemplatesScheduler {
    constructor() {
      super(db, firestore, storage);
    }

    async createTasks(tasks: TaskLike[], isNewTasks = false, track = true): Promise<number> {
      return tasks.length;
    }
  }

  let scheduler: MockTemplateSchedulerBase;
  let createTasksSpy: jest.SpyInstance;
  beforeEach(async () => {
    scheduler = new MockTemplateSchedulerBase();

    // Override remote database with local test database
    jest.spyOn(scheduler, 'getTemplatesCollection').mockReturnValue(collection as any);
    jest.spyOn(scheduler, 'logNewJobs').mockReturnValue(null as any);

    createTasksSpy = jest.spyOn(scheduler, 'createTasks');
  });

  it('should not create any periodic jobs after done with all', async () => {
    await collection.add({platform: 'dataStudio'});
    await collection.add({platform: 'sheets'});

    jest.spyOn(scheduler, 'currentMinute').mockReturnValue(2);

    const jobs = await scheduler.periodicJobs();
    expect(jobs.length).toEqual(0);
  });

  it('should create periodic only 1st template on 0 minute', async () => {
    const ref1 = await collection.add({platform: 'dataStudio'});
    const ref2 = await collection.add({platform: 'sheets'});

    const firstId = ref1.id < ref2.id ? ref1.id : ref2.id;

    jest.spyOn(scheduler, 'currentMinute').mockReturnValue(0);

    const jobs = await scheduler.periodicJobs();
    expect(jobs.length).toEqual(1);
    expect(jobs[0].refId).toEqual(firstId);
  });

  for (const platform of ['sheets', 'dataStudio']) {
    it(`should create a periodic job with type='${platform}'`, async () => {
      const ref1 = await collection.add({platform});
      jest.spyOn(scheduler, 'currentMinute').mockReturnValue(0);

      const count = await scheduler.addPeriodicJobs();
      expect(count).toEqual(1);

      const tasks: any[] = createTasksSpy.mock.calls[0][0];
      expect(tasks.length).toEqual(1);

      expect(tasks[0].collection).toEqual('templates');
      expect(tasks[0].refId).toEqual(ref1.id);
      expect(tasks[0].type).toEqual(platform);
    });
  }
});
