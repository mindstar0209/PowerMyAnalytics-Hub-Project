import {OutbrainAuth} from './outbrain.auth';

describe('OutbrainAuth', () => {
  let auth: OutbrainAuth;

  beforeEach(() => {
    auth = new OutbrainAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => OutbrainAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({credentials: {email: 'some-email'}});

    expect(account).toEqual({
      id: 'some-email',
      name: 'some-email',
      email: null,
      photoURL: null,
    });
  });
});
