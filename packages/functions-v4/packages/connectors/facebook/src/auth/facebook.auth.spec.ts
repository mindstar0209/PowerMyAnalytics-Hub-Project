import {FacebookAdsAuth} from './facebook.auth';

describe('FacebookAdsAuth', () => {
  let auth: FacebookAdsAuth;

  beforeEach(() => {
    auth = new FacebookAdsAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => FacebookAdsAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    // TODO spy on the api and check the correct values are returned
    expect(account).toEqual({});
  });
});
