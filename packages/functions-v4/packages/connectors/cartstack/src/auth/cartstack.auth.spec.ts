import {CartStackAuth} from './cartstack.auth';
import {CartStackAPIClient} from '../api/cartstack.api';

class MockCartStackAPI {
  async me() {
    return {
      data: {
        site: {
          URL: 'TestUrl',
        },
      },
    };
  }
}
describe('CartStackAuth', () => {
  let api: CartStackAPIClient;
  let auth: CartStackAuth;

  beforeEach(() => {
    api = new MockCartStackAPI() as unknown as CartStackAPIClient;
    auth = new CartStackAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => CartStackAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new CartStackAuth();

      getClientSpy = jest.spyOn(CartStackAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.name).toEqual('TestUrl');
    });
  });
});
