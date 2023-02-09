import {BigCommerceAPIClient} from '../api/bigcommerce.api';
import {MockedResponse} from '../bigCommerseMockedResponse';
import {BigCommerceAuth} from './bigcommerce.auth';

class MockBigCommerceAPI {
  async me() {
    return MockedResponse;
  }
}

describe('BigCommerceAuth', () => {
  let api: BigCommerceAPIClient;
  let auth: BigCommerceAuth;

  beforeEach(() => {
    api = new MockBigCommerceAPI() as unknown as BigCommerceAPIClient;
    auth = new BigCommerceAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => BigCommerceAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new BigCommerceAuth();

      getClientSpy = jest.spyOn(BigCommerceAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.name).toEqual('sell something');
      expect(account.id).toEqual('dummystoreid');
      expect(account.email).toEqual('tgjunkmail@gmail.com');
      expect(account.photoURL).toEqual(null);
      expect(account.timezone).toEqual('Europe/Paris');
      expect(account.currency).toEqual('EUR');
    });
  });
});
