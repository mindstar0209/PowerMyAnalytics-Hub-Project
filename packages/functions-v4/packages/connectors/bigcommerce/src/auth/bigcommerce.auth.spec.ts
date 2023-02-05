import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {BigCommerceAPIClient} from '../api/bigcommerce.api';
import {BigCommerceAuth} from './bigcommerce.auth';
class MockBigCommerceAPI {
  async me() {
    return {
      data: {
        id: 'dummystoreid',
        account_uuid: 'theaccount_uuid',
        domain: 'sell-something.mybigcommerce.com',
        secure_url: 'https://sell-something.mybigcommerce.com',
        control_panel_base_url: 'https://store-dummystoreid.mybigcommerce.com',
        status: 'prelaunch',
        name: 'sell something',
        first_name: 'Bob',
        last_name: 'Geldoff',
        address: '',
        country: 'France',
        country_code: 'FR',
        phone: '',
        admin_email: 'tgjunkmail@gmail.com',
        order_email: 'info@sell-something.mybigcommerce.com',
        favicon_url: 'https://cdn11.bigcommerce.com/r-54bc13dfdcfbafddae13db5d2b81dca04abe12ab/img/bc_favicon.ico',
        timezone: {
          name: 'Europe/Paris',
          raw_offset: 3600,
          dst_offset: 3600,
          dst_correction: false,
          date_format: {
            display: 'd.m.y',
            export: 'jS M Y',
            extended_display: 'd.m.y G:i',
          },
        },
        language: 'en',
        currency: 'EUR',
        currency_symbol: '€',
        decimal_separator: ',',
        thousands_separator: ' ',
        decimal_places: 2,
        currency_symbol_location: 'right',
        weight_units: 'KGS',
        dimension_units: 'Centimeters',
        dimension_decimal_places: 2,
        dimension_decimal_token: ',',
        dimension_thousands_token: ' ',
        plan_name: '15 Day Trial',
        plan_level: 'Trial Plan Store',
        plan_is_trial: true,
        industry: '',
        logo: [],
        is_price_entered_with_tax: false,
        store_id: 222222,
        default_site_id: 1000,
        default_channel_id: 1,
        active_comparison_modules: [],
        features: {
          stencil_enabled: true,
          sitewidehttps_enabled: true,
          facebook_catalog_id: '',
          checkout_type: 'optimized',
          wishlists_enabled: true,
          graphql_storefront_api_enabled: true,
          shopper_consent_tracking_enabled: true,
          multi_storefront_enabled: false,
        },
      },
      extras: [],
    } as unknown as DataResponse;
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
