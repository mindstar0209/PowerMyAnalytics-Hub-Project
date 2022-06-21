import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {CollectionReference} from '@firebase/firestore-types';
import * as httpErrors from 'http-errors';
import {CollectionService} from './collection.service';

describe('Collection Service', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: CollectionReference;
  let service: CollectionService;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('collection');
    service = new CollectionService('collection');
    service.initFirebase(testEnvironment.firestore);
  });

  it('should throw error when missing document', async () => {
    await expect(service.get('test')).rejects.toBeInstanceOf(httpErrors.NotFound);
  });

  it('should not throw error when existing document', async () => {
    await collection.doc('test').set({platform: 'dataStudio'});

    const snapshot = await service.get('test');

    expect(snapshot.id).toEqual('test');
  });
});
