import {HubSpotAuth} from './hubspot.auth';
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
  let auth: HubSpotAuth;
  let api: HubspotAPIClient;
  const testEnvironment = setupFirebaseTestEnvironment();

  beforeAll(() => {
    HubspotAPIClient.rtdb = testEnvironment.database;
    api = new MockHubspotAPIClient() as unknown as HubspotAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => HubSpotAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should create HubspotAPIClient', () => {
    expect(HubSpotAuth.getClient({token: 'mewomew'} as unknown as HubSpotAuth)).toBeTruthy();
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new HubSpotAuth();
      getClientSpy = jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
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
    expect(HubSpotAuth.getClient({token: 'mewomew'} as unknown as HubSpotAuth)).toBeTruthy();
  });
});
