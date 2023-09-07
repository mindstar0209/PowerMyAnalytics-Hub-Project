import {HubspotAuth} from './hubspot.auth';
import {HubspotAPIClient} from '../api/hubspot.api';
import {FirebaseDatabase} from '@firebase/database-types';
import {admin} from '@pma-functions/core/src/firebase';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

class MockHubspotAPIClient {
  static rtdb: FirebaseDatabase;
  ref: admin.database.Reference = HubspotAPIClient.rtdb.ref().child('requests').child('hubspot');

  async me() {
    return {
      id: '123',
      name: 'mock',
      email: 'mock@email.com',
      photoURL: null,
    };
  }
}

describe('HubspotAuth', () => {
  let auth: HubspotAuth;
  let api: HubspotAPIClient;
  const testEnvironment = setupFirebaseTestEnvironment();

  beforeAll(() => {
    HubspotAPIClient.rtdb = testEnvironment.database;
    api = new MockHubspotAPIClient() as unknown as HubspotAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => HubspotAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should create HubspotAPIClient', () => {
    expect(HubspotAuth.getClient({token: 'mewomew'} as unknown as HubspotAuth)).toBeTruthy();
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new HubspotAuth();
      getClientSpy = jest.spyOn(HubspotAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();
      expect(account).toEqual({
        email: 'mock@email.com',
        id: '123',
        name: 'mock',
        photoURL: null,
      });
    });
  });

  it('should get  HubspotAPIClient', () => {
    expect(HubspotAuth.getClient({token: 'mewomew'} as unknown as HubspotAuth)).toBeTruthy();
  });
});
