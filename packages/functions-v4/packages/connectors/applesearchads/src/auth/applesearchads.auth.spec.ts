import {AppleSearchAdsAuth} from './applesearchads.auth';
import {AppleSearchAdsAPIClient} from '../api/applesearchads.api';

describe('AppleSearchAdsAuth', () => {
  let api: AppleSearchAdsAPIClient;
  let auth: AppleSearchAdsAuth;
  let credentials: {clientId: string; keyId: string; teamId: string};

  it('should throw error for missing account token', () => {
    expect(() => AppleSearchAdsAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getUserSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new AppleSearchAdsAuth();
      credentials = {
        clientId: 'client_id',
        keyId: 'key_id',
        teamId: 'team_id',
      };
      getClientSpy = jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);
      getUserSpy = jest.spyOn(api, 'getUser');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({credentials});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getUserSpy).toHaveBeenCalled();

      expect(account.id).toEqual('2982550');
      expect(account.name).toEqual('Andre Pitie');
    });
  });
});
