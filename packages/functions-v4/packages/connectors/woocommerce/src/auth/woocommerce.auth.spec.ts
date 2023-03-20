import {WoocommerceAuth} from './woocommerce.auth';
import {WoocommerceAPIClient} from '../api/woocommerce.api';

class MockWoocommerceAPI {
  async user() {
    return {
      siteAddress: 'realconservera-com',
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

      expect(getClientSpy).toHaveBeenCalled();
      expect(usersSpy).toHaveBeenCalled();

      expect(account).toBeDefined();
      expect(account.id).toEqual('realconservera-com');
      expect(account.name).toEqual('realconservera-com');
    });
  });
});
