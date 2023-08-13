import {Amazonmwsauth} from './amazonmwsauth';

describe('AmazonMwsAuth', () => {
  let auth: Amazonmwsauth;

  beforeEach(() => {
    auth = new Amazonmwsauth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => Amazonmwsauth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({seller_id: 'A101D3ANBZ4EWI'}, {} as any, {
      name: 'Nomada (A101D3ANBZ4EWI)',
      marketplace: 'A1AM78C64UM0Y8',
      isFBA: 'true',
    });

    expect(account).toEqual({
      id: 'A101D3ANBZ4EWI',
      name: 'Nomada (A101D3ANBZ4EWI) (A101D3ANBZ4EWI)',
      marketplace: 'A1AM78C64UM0Y8',
      email: null,
      photoURL: null,
      isFBA: 'true',
    });
  });

  it('should get only id when there is no extra', async () => {
    const account = await auth.account({seller_id: 'A101D3ANBZ4EWI'});

    expect(account).toEqual({
      id: 'A101D3ANBZ4EWI',
    });
  });
});
