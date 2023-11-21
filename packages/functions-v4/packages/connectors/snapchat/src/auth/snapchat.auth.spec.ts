import {SnapchatAuth} from './snapchat.auth';
import {SnapchatAPIClient} from '../api/snapchat.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

class MockSnapchatAPIClient {
  async me() {
    return {
      id: '123',
      organization_id: '345',
      display_name: 'user123',
      email: 'user123@gmail.com',
    };
  }
}

describe('SnapchatAuth', () => {
  let api: SnapchatAPIClient;
  let auth: SnapchatAuth;
  const testEnvironment = setupFirebaseTestEnvironment();

  beforeAll(() => {
    SnapchatAPIClient.rtdb = testEnvironment.database;
    api = new MockSnapchatAPIClient() as unknown as SnapchatAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => SnapchatAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new SnapchatAuth();
      getClientSpy = jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();
      expect(account.id).toEqual('123');
      expect(account.organization_id).toEqual('345');
      expect(account.name).toEqual('user123');
      expect(account.email).toEqual('user123@gmail.com');
      expect(account.photoURL).toEqual(null);
    });
  });
});
