import {GoogleAPIClient} from '../api/google.api';
import {GoogleAuth} from './google.auth';

class MockGoogleAPI {
  async userInfo() {
    return {
      sub: '100369494734555415588',
      name: 'Morgan Jones',
      given_name: 'Morgan',
      family_name: 'Jones',
      profile: 'https://plus.google.com/100369494734555415588',
      picture: 'https://lh3.googleusercontent.com/a/AAcHTtfIMB8HO8HIIucd8ml1NLxvOBSWutjGk8bDRdWiI75hHQ=s96-c',
      email: 'morgan.jones@powermyanalytics.com',
      email_verified: true,
      locale: 'en',
      hd: 'powermyanalytics.com',
    };
  }
}

describe('GoogleAuth', () => {
  let api: GoogleAPIClient;
  let auth: GoogleAuth;

  beforeAll(() => {
    api = new MockGoogleAPI() as unknown as GoogleAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => GoogleAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let userInfoSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new GoogleAuth();

      getClientSpy = jest.spyOn(GoogleAuth, 'getClient').mockImplementation(() => api);
      userInfoSpy = jest.spyOn(api, 'userInfo');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(userInfoSpy).toHaveBeenCalled();

      expect(account.id).toEqual('100369494734555415588');
      expect(account.name).toEqual('Morgan Jones');
      expect(account.email).toEqual('morgan.jones@powermyanalytics.com');
      expect(account.photoURL).toEqual(
        'https://lh3.googleusercontent.com/a/AAcHTtfIMB8HO8HIIucd8ml1NLxvOBSWutjGk8bDRdWiI75hHQ=s96-c'
      );
      expect(account.dontOverrideTZ).toEqual(false);
    });
  });
});
