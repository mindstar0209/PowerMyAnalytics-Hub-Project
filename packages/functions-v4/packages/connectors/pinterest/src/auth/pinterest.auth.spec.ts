import {PinterestAuth} from './pinterest.auth';
import {PinterestAPIClient} from '../api/pinterest.api';

class MockPinterestAPI {
  async me() {
    return {
      id: '123',
      email: null,
      business_name: 'Testy McTestface',
      profile_image: 'https://s.pinimg.com/images/user/default_60.png',
    };
  }
}

describe('PinterestAuth', () => {
  let api: PinterestAPIClient;
  let auth: PinterestAuth;

  beforeAll(() => {
    api = new MockPinterestAPI() as unknown as PinterestAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => PinterestAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new PinterestAuth();

      getClientSpy = jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should override "name" with "full_name"', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.name).toEqual('Testy McTestface');
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.id).toEqual('123');
      expect(account.name).toEqual('Testy McTestface');
      expect(account.email).toEqual(null);
      expect(account.photoURL).toEqual('https://s.pinimg.com/images/user/default_60.png');
    });
  });
});
