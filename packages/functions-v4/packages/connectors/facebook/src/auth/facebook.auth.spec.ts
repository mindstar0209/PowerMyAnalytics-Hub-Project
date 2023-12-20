import {FacebookAdsAuth} from './facebook.auth';
import {FacebookAdsAPIClient} from '../api/facebook.api';

describe('FacebookAdsAuth', () => {
  let auth: FacebookAdsAuth;

  it('should throw error for missing account token', () => {
    expect(() => FacebookAdsAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let apiSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new FacebookAdsAuth();
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      function setupMockReport(func: CallableFunction) {
        class MockFacebookAdsAPIClient {
          async me(...args: any[]) {
            return func(...args);
          }
        }

        const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
        jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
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
    //TODO SHOULD BE TESTED?
    /*
            it('should get scopes', async () => {
              function setupMockReport(func: CallableFunction) {
                class MockFacebookAdsAPIClient {
                  async debugToken(...args: any[]) {
                    return func(...args);
                  }
                }
        
                const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
                jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
                return jest.spyOn(api, 'debugToken');
              }
        
              apiSpy = setupMockReport(() => ({
                data: {
                  scopes: [
                    'email',
                    'ads_management',
                    'ads_read',
                    'business_management',
                    'instagram_basic',
                    'instagram_manage_insights',
                    'leads_retrieval',
                    'read_insights',
                    'pages_read_engagement',
                    'pages_read_user_content',
                    'pages_show_list',
                  ],
                },
              }));
              const scopes = await auth.getScopes({access_token:'123'} );
        
              expect(scopes).toEqual({});
            });*/
  });
});
