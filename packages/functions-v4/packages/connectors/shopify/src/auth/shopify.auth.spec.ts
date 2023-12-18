import {ShopifyAuth} from './shopify.auth';
import {ShopifyAPIClient} from '../api/shopify.api';

class MockShopifyAPI {
  async shop() {
    return {
      id: 27000635501,
      name: 'powermyanalytics',
      email: 'morgan.jones@powermyanalytics.com',
      currency: 'USD',
      plan_name: 'affiliate',
      iana_timezone: 'America/New_York',
    };
  }
}

describe('ShopifyAuth', () => {
  let api: ShopifyAPIClient;
  let auth: ShopifyAuth;

  beforeAll(() => {
    api = new MockShopifyAPI() as unknown as ShopifyAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => ShopifyAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let shopSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new ShopifyAuth();

      getClientSpy = jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);
      shopSpy = jest.spyOn(api, 'shop');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should extract shop id when input is shop id only', () => {
      expect(auth.extractShopId('the-laundress-ny')).toEqual('the-laundress-ny');
    });

    it('should extract shop id when input prefix includes https', () => {
      expect(auth.extractShopId('https://the-laundress-ny.myshopify.com/')).toEqual('the-laundress-ny');
    });

    it('should extract shop id when input prefix includes http', () => {
      expect(auth.extractShopId('http://the-laundress-ny.myshopify.com/')).toEqual('the-laundress-ny');
    });

    it("should extract shop id when input prefix doesn't includes http", () => {
      expect(auth.extractShopId('the-laundress-ny.myshopify.com/')).toEqual('the-laundress-ny');
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({shop_id: 'powermyanalytics'});

      expect(getClientSpy).toHaveBeenCalled();
      expect(shopSpy).toHaveBeenCalled();

      expect(account.id).toEqual('27000635501'); // id must be a string
      expect(account.name).toEqual('powermyanalytics');
      expect(account.email).toEqual('morgan.jones@powermyanalytics.com');
      expect(account.photoURL).toEqual(null);

      expect(account.currency).toEqual('USD');
      expect(account.plan_name).toEqual('affiliate');
      expect(account.timezone).toEqual('America/New_York');
    });
  });
});
