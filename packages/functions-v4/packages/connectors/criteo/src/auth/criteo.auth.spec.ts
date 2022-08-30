import {CriteoAuth} from './criteo.auth';

describe('CriteoAuth', () => {
  let auth: CriteoAuth;

  beforeEach(() => {
    auth = new CriteoAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    // TODO spy on the api and check the correct values are returned
    expect(account).toEqual({});
  });
});
