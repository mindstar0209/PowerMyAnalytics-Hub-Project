import firebase from 'firebase/compat';
import {TemplatesScheduler} from './templates.scheduler';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CollectionReference} from '@firebase/firestore-types';

describe('TemplatesScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: CollectionReference;
  let ref: firebase.database.Reference;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('templates');
    ref = testEnvironment.database.ref().child('scheduler').child('templates');
  });

  let scheduler: TemplatesScheduler;
  beforeEach(async () => {
    scheduler = new TemplatesScheduler(testEnvironment.database, testEnvironment.firestore, testEnvironment.storage);

    // Override remote database with local test database
    jest.spyOn(scheduler, 'getTemplatesCollection').mockReturnValue(collection as any);
    jest.spyOn(scheduler, 'logNewJobs').mockReturnValue(null as any);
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

      const schedulerSnapshot = await ref.get();
      expect(schedulerSnapshot.exists()).toBeTruthy();

      const {queue} = schedulerSnapshot.val();
      const tasks: any[] = Object.values(queue);
      expect(tasks.length).toEqual(1);

      expect(tasks[0].collection).toEqual('templates');
      expect(tasks[0].refId).toEqual(ref1.id);
      expect(tasks[0].type).toEqual(platform);
    });
  }
});
