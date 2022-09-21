import {__PROVIDER_NAME__Auth} from './__PROVIDER_TYPE__.auth';

describe('__PROVIDER_NAME__Auth', () => {
  let auth: __PROVIDER_NAME__Auth;

  beforeEach(() => {
    auth = new __PROVIDER_NAME__Auth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => __PROVIDER_NAME__Auth.getClient({})).toThrow(new Error('Missing account token'))
  })

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    // TODO spy on the api and check the correct values are returned
    expect(account).toEqual({
    });
  });
});