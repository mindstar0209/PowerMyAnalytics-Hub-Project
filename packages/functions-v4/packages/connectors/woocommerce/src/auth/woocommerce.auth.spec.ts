import {WooCommerceAuth} from './woocommerce.auth';
import {WooCommerceAPIClient} from '../api/woocommerce.api';

class MockWooCommerceAPI {
  // unique use case for this connector, method in API actually not returning any value
  async userSettings() {
    return {
      consumerKey: 'ck_f54ec89dcbde1bc097ef5aaa47091e0eefd01b34',
      consumerSecret: process.env.WOOCOMMERCE_CONSUMER_SECRET,
      siteAddress: 'realconservera.com',
    };
  }
}

describe('WooCommerceAuth', () => {
  let api: WooCommerceAPIClient;
  let auth: WooCommerceAuth;

  beforeEach(() => {
    api = new MockWooCommerceAPI() as unknown as WooCommerceAPIClient;
    auth = new WooCommerceAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => WooCommerceAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let userSettingsSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new WooCommerceAuth();

      getClientSpy = jest.spyOn(WooCommerceAuth, 'getClient').mockImplementation(() => api);
      userSettingsSpy = jest.spyOn(api, 'userSettings');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should create API instance for test', () => {
      expect(api).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({siteAddress: 'realconservera-com'});

      expect(getClientSpy).toHaveBeenCalled();
      expect(userSettingsSpy).toHaveBeenCalled();

      expect(account).toBeDefined();
      expect(account.id).toEqual('realconservera-com');
      expect(account.name).toEqual('realconservera-com');
    });
  });
});
