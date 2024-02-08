import {TheTradeDeskAuth} from './thetradedesk.auth';
import {TheTradeDeskAPIClient} from '../api/thetradedesk.api';

class MockTheTradeDeskAPI {
  async partner() {
    return {
      PartnerId: 'v1q2r0f',
      PartnerName: 'Octane Marketing',
    };
  }
}

describe('TheTradeDeskAuth', () => {
  let api: TheTradeDeskAPIClient;
  let auth: TheTradeDeskAuth;

  beforeAll(() => {
    api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
  });

  beforeEach(() => {
    auth = new TheTradeDeskAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => TheTradeDeskAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getUserSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new TheTradeDeskAuth();

      getClientSpy = jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);
      getUserSpy = jest.spyOn(api, 'partner');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getUserSpy).toHaveBeenCalled();

      expect(account.id).toEqual('v1q2r0f');
      expect(account.name).toEqual('Octane Marketing');
      expect(account.email).toBeNull();
      expect(account.photoURL).toBeNull();
    });
  });
});
