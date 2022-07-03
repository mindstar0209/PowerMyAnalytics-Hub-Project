import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {CollectionReference} from '@firebase/firestore-types';
import {accountsService} from '../index';

describe('Accounts Service', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: CollectionReference;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('accounts');
  });

  async function testAddOrganization(addTimes = 1) {
    const organizationId = 'testOrganization';
    const organizationsCollection = testEnvironment.firestore.collection('organizations');
    await organizationsCollection.doc(organizationId).set({});

    const accountId = 'testAccount';
    await collection.doc(accountId).set({});

    for (let i = 0; i < addTimes; i++) {
      await accountsService.addOrganization(accountId, organizationId);
    }

    const account = await accountsService.get(accountId);
    const organizations = account.get('organizations');
    expect(organizations.length).toEqual(1);
    expect(organizations[0].id).toEqual(organizationId);
  }

  it('should add organization to account', async () => {
    await testAddOrganization(1);
  });

  it('should add existing organization to account not change account', async () => {
    const spy = jest.spyOn(accountsService, 'addOrganization');
    await testAddOrganization(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('should set token on account', async () => {
    await accountsService.create('test', {});
    await accountsService.setToken('test', {});
    const account = await accountsService.get('test');
    expect(account.get('token')).toBeTruthy();
  });
});
