import {EbayAuth} from './ebay.auth';
import {EbayAPIClient} from '../api/ebay.api';

class MockEbayAPI {
  async me() {
    return {
      data: {
        GetUserResponse: {
          User: {
            UserID: 'cellularstore',
            Email: 'ebaysales@umwireless.com',
            Site: 'US',
          },
        },
      },
    };
  }
}

describe('EbayAuth', () => {
  let api: EbayAPIClient;
  let auth: EbayAuth;

  beforeEach(() => {
    api = new MockEbayAPI() as unknown as EbayAPIClient;
    auth = new EbayAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => EbayAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new EbayAuth();

      getClientSpy = jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});
      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.id).toEqual('cellularstore');
      expect(account.name).toEqual('ebaysales@umwireless.com');
      expect(account.email).toEqual('ebaysales@umwireless.com');
      expect(account.site).toEqual('US');
    });
  });
});
