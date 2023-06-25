import {AmazonMwsAuth} from './amazonmws.auth';

describe('AmazonMwsAuth', () => {
  let auth: AmazonMwsAuth;

  beforeEach(() => {
    auth = new AmazonMwsAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => AmazonMwsAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account(
      {seller_id: 'A101D3ANBZ4EWI'},
      {
        name: 'Nomada (A101D3ANBZ4EWI)',
        marketplace: 'A1AM78C64UM0Y8',
        isFBA: 'true',
      }
    );

    expect(account).toEqual({
      id: 'A101D3ANBZ4EWI',
      name: 'Nomada (A101D3ANBZ4EWI) (A101D3ANBZ4EWI)',
      marketplace: 'A1AM78C64UM0Y8',
      email: null,
      photoURL: null,
      isFBA: 'true',
    });
  });
});
