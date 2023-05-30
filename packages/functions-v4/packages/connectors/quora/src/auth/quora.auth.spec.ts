import {QuoraAuth} from './quora.auth';

describe('QuoraAuth', () => {
  let auth: QuoraAuth;

  beforeEach(() => {
    auth = new QuoraAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => QuoraAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    // TODO spy on the api and check the correct values are returned
    expect(account).toEqual({});
  });
});
