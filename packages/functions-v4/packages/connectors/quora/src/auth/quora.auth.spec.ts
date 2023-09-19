import {QuoraAuth} from './quora.auth';
import {QuoraAPIClient} from '../api/quora.api';

class MockQuoraAPI {
  async me() {
    return {
      id: '123',
      publicName: 'Testy',
    };
  }
}

describe('QuoraAuth', () => {
  let auth: QuoraAuth;
  let api: QuoraAPIClient;

  beforeEach(() => {
    api = new MockQuoraAPI() as unknown as QuoraAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => QuoraAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new QuoraAuth();
      getClientSpy = jest.spyOn(QuoraAuth, 'getClient').mockImplementation(() => api);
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
      expect(account.name).toEqual('Testy');
      expect(account.email).toEqual(null);
      expect(account.photoURL).toEqual(null);
    });
  });
});
