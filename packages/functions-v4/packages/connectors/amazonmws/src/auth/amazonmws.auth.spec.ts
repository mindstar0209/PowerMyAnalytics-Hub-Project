import {AmazonMWSAuth} from './amazonmws.auth';
import {Token} from 'simple-oauth2';

describe('AmazonMwsAuth', () => {
  let auth: AmazonMWSAuth;

  beforeEach(() => {
    auth = new AmazonMWSAuth();
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should throw error for missing account token', () => {
    expect(() => AmazonMWSAuth.getClient({marketplace: 'abc'})).toThrow(new Error('Missing account token'));
  });

  it('should throw error for missing default marketplace', () => {
    const token: Token = ['some token'];
    expect(() => AmazonMWSAuth.getClient({token})).toThrow(new Error('Missing account default marketplace'));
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
