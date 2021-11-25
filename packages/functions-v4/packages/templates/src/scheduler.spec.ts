import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {RulesTestEnvironment} from '@firebase/rules-unit-testing/dist/src/public_types';
import firebase from 'firebase/compat';
import {TemplatesScheduler} from './scheduler';


describe('TemplatesScheduler', () => {
  let env: RulesTestEnvironment;
  // let db: firebase.database.Database;
  let collection: firebase.firestore.CollectionReference;
  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'test',
      firestore: {host: 'localhost', port: 9000},
      database: {host: 'localhost', port: 9000},
    });
    const context = env.unauthenticatedContext();
    // db = context.database();
    collection = context.firestore().collection('templates');
  });

  let scheduler: TemplatesScheduler;
  beforeEach(async () => {
    // await env.clearDatabase();
    await env.clearFirestore();
    scheduler = new TemplatesScheduler();

    // Override remote database with local test database
    spyOn(scheduler, 'getTemplatesCollection').and.returnValue(collection);
  });

  afterAll(async () => {
    await env.cleanup()
  });

  it('should create periodic only 1st template on 0 minute', async () => {
    await collection.add({platform: 'dataStudio'});
    await collection.add({platform: 'sheets'});

    const templates = await collection.get();
    console.log(templates.docs);
  });


});
