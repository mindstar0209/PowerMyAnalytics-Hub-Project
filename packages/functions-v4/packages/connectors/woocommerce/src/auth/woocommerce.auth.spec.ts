import {WoocommerceAuth} from './woocommerce.auth';
import {WoocommerceAPIClient} from '../api/woocommerce.api';

class MockWoocommerceAPI {
  async user() {
    return {
      id: 'userId-1',
      name: 'userName-1',
    };
  }
}

describe('WoocommerceAuth', () => {
  let api: WoocommerceAPIClient;
  let auth: WoocommerceAuth;

  beforeEach(() => {
    api = new MockWoocommerceAPI() as unknown as WoocommerceAPIClient;
    auth = new WoocommerceAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => WoocommerceAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let usersSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new WoocommerceAuth();
      getClientSpy = jest.spyOn(WoocommerceAuth, 'getClient').mockImplementation(() => api);
      usersSpy = jest.spyOn(api, 'user');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      // TODO spy on the api and check the correct values are returned
      expect(getClientSpy).toHaveBeenCalled();
      expect(usersSpy).toHaveBeenCalled();

      expect(account.id).toEqual('userId-1');
      expect(account.name).toEqual('userName-1');
    });
  });
});
