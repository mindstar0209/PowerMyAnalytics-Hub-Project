import {ShareASaleAuth} from './shareasale.auth';

describe('ShareASaleAuth', () => {
  let auth: ShareASaleAuth;

  beforeEach(() => {
    auth = new ShareASaleAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => ShareASaleAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({merchantId: 'some-id', name: 'some-name'});

    expect(account).toEqual({
      id: 'some-id',
      name: 'some-name',
      email: null,
      photoURL: null,
    });
  });
});
