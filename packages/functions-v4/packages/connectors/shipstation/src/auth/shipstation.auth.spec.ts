import {ShipStationAuth} from './shipstation.auth';
import {ShipStationAPIClient} from '../api/shipstation.api';

class MockShipStationAPI {
  async me() {
    return {
      data: [
        {
          userId: 'userId-1',
          userName: 'userName-1',
          name: 'name-1',
        },
      ],
    };
  }
}

describe('ShipStationAuth', () => {
  let api: ShipStationAPIClient;
  let auth: ShipStationAuth;

  beforeEach(() => {
    api = new MockShipStationAPI() as unknown as ShipStationAPIClient;
    auth = new ShipStationAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => ShipStationAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new ShipStationAuth();

      getClientSpy = jest.spyOn(ShipStationAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.id).toEqual('userId-1');
      expect(account.name).toEqual('name-1');
      expect(account.userName).toEqual('userName-1');
    });
  });
});
