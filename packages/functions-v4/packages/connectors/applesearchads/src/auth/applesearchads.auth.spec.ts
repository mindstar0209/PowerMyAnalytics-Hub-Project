import {AppleSearchAdsAuth} from './applesearchads.auth';
import {AppleSearchAdsAPIClient} from '../api/applesearchads.api';

class MockAppleSearchAdsAPI {
  async getUser() {
    return {
      orgName: 'Andre Pitie',
      orgId: 2982550,
      currency: 'EUR',
      timeZone: 'Europe/Berlin',
      paymentModel: 'PAYG',
      roleNames: ['API Read Only'],
      parentOrgId: null,
      displayName: 'Andre Pitie',
    };
  }
}

describe('AppleSearchAdsAuth', () => {
  let api: AppleSearchAdsAPIClient;
  let auth: AppleSearchAdsAuth;

  beforeAll(() => {
    api = new MockAppleSearchAdsAPI() as unknown as AppleSearchAdsAPIClient;
  });

  beforeEach(() => {
    auth = new AppleSearchAdsAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => AppleSearchAdsAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getUserSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new AppleSearchAdsAuth();

      getClientSpy = jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);
      getUserSpy = jest.spyOn(api, 'getUser');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getUserSpy).toHaveBeenCalled();

      expect(account.id).toEqual(2982550);
      expect(account.name).toEqual('Andre Pitie');
      expect(account.currency).toEqual('EUR');
      expect(account.timezone).toEqual('Europe/Berlin');
      expect(account.email).toBeNull();
      expect(account.photoURL).toBeNull();
    });
  });
});
