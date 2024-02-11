import {FacebookAuth} from './facebook.auth';
import {FacebookAPIClient} from '../api/facebook.api';

describe('FacebookAuth', () => {
  let auth: FacebookAuth;

  it('should throw error for missing account token', () => {
    expect(() => FacebookAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let apiSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new FacebookAuth();
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      function setupMockReport(func: CallableFunction) {
        class MockFacebookAPIClient {
          async me(...args: any[]) {
            return func(...args);
          }
        }

        const api = new MockFacebookAPIClient() as unknown as FacebookAPIClient;
        jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
        return jest.spyOn(api, 'me');
      }

      apiSpy = setupMockReport(() => ({
        id: '123',
        name: 'user123',
        email: 'user123@gmail.com',
        timezone: 'America/Los_Angeles',
        photoURL: 'https://graph.facebook.com/123/picture?type=small',
      }));

      const account = await auth.account({});

      expect(apiSpy).toHaveBeenCalled();
      expect(account.id).toEqual('123');
      expect(account.name).toEqual('user123');
      expect(account.email).toEqual('user123@gmail.com');
      expect(account.timezone).toEqual('America/Los_Angeles');
      expect(account.photoURL).toEqual('https://graph.facebook.com/123/picture?type=small');
    });
  });
});
