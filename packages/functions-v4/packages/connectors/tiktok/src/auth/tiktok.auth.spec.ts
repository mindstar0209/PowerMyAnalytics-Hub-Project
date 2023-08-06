import {TikTokAuth} from './tiktok.auth';
import {TikTokAPIClient} from '../api/tiktok.api';

class MockTikTokAPI {
  async user() {
    return {
      core_user_id: '7091196871386137601',
      display_name: 'user3961671509598',
      email: 'c***g@gmail.com',
    };
  }
}

describe('TikTokAuth', () => {
  let api: TikTokAPIClient;
  let auth: TikTokAuth;

  beforeAll(() => {
    api = new MockTikTokAPI() as unknown as TikTokAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => TikTokAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new TikTokAuth();

      getClientSpy = jest.spyOn(TikTokAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'user');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.id).toEqual('7091196871386137601');
      expect(account.name).toEqual('user3961671509598');
      expect(account.email).toEqual('c***g@gmail.com');
      expect(account.photoURL).toEqual(null);
    });
  });
});
