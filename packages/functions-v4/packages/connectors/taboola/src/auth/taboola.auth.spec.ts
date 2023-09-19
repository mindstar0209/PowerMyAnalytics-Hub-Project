import {TaboolaAuth} from './taboola.auth';
import {TaboolaAPIClient} from '../api/taboola.api';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('TaboolaAuth', () => {
  class MockTaboolaAPIClient {
    async me() {
      return new DataResponse({
        account_id: '123',
        full_name: 'mock',
        username: 'mock@email.com',
        photoURL: null,
      });
    }
  }

  let auth: TaboolaAuth;
  let api: TaboolaAPIClient;

  beforeAll(() => {
    api = new MockTaboolaAPIClient() as unknown as TaboolaAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => TaboolaAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should create TaboolaAPIClient', () => {
    expect(TaboolaAuth.getClient({token: 'mewomew'} as unknown as TaboolaAuth)).toBeTruthy();
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new TaboolaAuth();
      getClientSpy = jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({token: '123'});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();
      expect(account.id).toEqual('123');
      expect(account.name).toEqual('mock');
      expect(account.email).toEqual('mock@email.com');
      expect(account.photoURL).toBeNull();
    });
  });

  it('should get TaboolaAPIClient', () => {
    expect(TaboolaAuth.getClient({token: 'mewomew'} as unknown as TaboolaAuth)).toBeTruthy();
  });
});
