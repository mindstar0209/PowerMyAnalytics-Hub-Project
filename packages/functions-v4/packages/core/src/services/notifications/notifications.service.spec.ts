import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {CollectionReference} from '@firebase/firestore-types';
import {accountsService, notificationsService, organizationsService} from '../index';

describe('Notifications Service', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: CollectionReference;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('notifications');
  });

  it('should notify account token expired', async () => {
    const account = accountsService.ref('testAccount');
    const organization = organizationsService.ref('testOrg');
    await notificationsService.notifyAccountTokenExpired(account, 'testType', 'testName', [organization]);

    const snapshot = await collection.get();
    const docs = snapshot.docs;
    expect(docs.length).toEqual(1);
    const doc = docs[0].data();
    expect(doc.accountId).toEqual(account.id);
    expect(doc.name).toEqual('testName');
    expect(doc.provider).toEqual('testType');
    expect(doc.to.length).toEqual(1);
    expect(doc.to[0].id).toEqual(organization.id);
  });
});
