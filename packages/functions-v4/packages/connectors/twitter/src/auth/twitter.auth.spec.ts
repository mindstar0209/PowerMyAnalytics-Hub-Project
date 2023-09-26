import {TwitterAuth} from './twitter.auth';
import {TwitterAPIClient} from '../api/twitter.api';

class MockTwitterAPI {
  async accountInfo() {
    return {
      id: 1057843424,
      id_str: '1057843424',
      name: 'Power My Analytics',
      email: 'social@powermyanalytics.com',
      profile_image_url_https: 'https://pbs.twimg.com/profile_images/1682446384216023040/diehleVV_normal.jpg',
    };
  }
}

describe('TwitterAuth', () => {
  let auth: TwitterAuth;

  let api: TwitterAPIClient;

  beforeAll(() => {
    api = new MockTwitterAPI() as unknown as TwitterAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => TwitterAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let accountInfoSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new TwitterAuth();
      getClientSpy = jest.spyOn(TwitterAuth, 'getClient').mockImplementation(() => api);
      accountInfoSpy = jest.spyOn(api, 'accountInfo');
    });

    it('should create', () => {
      expect(auth).toBeDefined();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(accountInfoSpy).toHaveBeenCalled();

      expect(account.id).toEqual('1057843424');
      expect(account.name).toEqual('Power My Analytics');
      expect(account.email).toEqual('social@powermyanalytics.com');
      expect(account.photoURL).toEqual('https://pbs.twimg.com/profile_images/1682446384216023040/diehleVV_normal.jpg');
    });
  });
});
