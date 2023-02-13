import {BigCommerceAuth} from './bigcommerce.auth';

describe('BigCommerceAuth', () => {
  let auth: BigCommerceAuth;

  beforeEach(() => {
    auth = new BigCommerceAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => BigCommerceAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    // TODO spy on the api and check the correct values are returned
    expect(account).toEqual({});
  });
});
