import {CriteoAuth} from './criteo.auth';

describe('CriteoAuth', () => {
  let auth: CriteoAuth;
  let credentials: {clientId: string; name: string; currency: string};

  beforeEach(() => {
    auth = new CriteoAuth();
    credentials = {
      clientId: 'client_id',
      name: 'Account Name',
      currency: 'ILS',
    };
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => CriteoAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({credentials});

    expect(account).toEqual({
      id: 'client_id_ILS',
      name: 'Account Name (ILS)',
      email: null,
      photoURL: null,
      currency: 'ILS',
    });
  });

  it('should create different account given different currency', async () => {
    const accountA = await auth.account({credentials});
    credentials.currency = 'USD';
    const accountB = await auth.account({credentials});

    expect(accountA.id).not.toEqual(accountB.id);
  });
});
