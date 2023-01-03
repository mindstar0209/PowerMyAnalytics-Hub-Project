import {AdRollAuth} from './adroll.auth';
import {AdRollAPIClient} from '../api/adroll.api';

class MockAdRollAPI {
  async getOrganization() {
    return {
      eid: '123',
      name: 'Testy',
    };
  }
}

describe('AdRollAuth', () => {
  let auth: AdRollAuth;

  let api: AdRollAPIClient;

  beforeAll(() => {
    api = new MockAdRollAPI() as unknown as AdRollAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => AdRollAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getOrganizationSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new AdRollAuth();
      getClientSpy = jest.spyOn(AdRollAuth, 'getClient').mockImplementation(() => api);
      getOrganizationSpy = jest.spyOn(api, 'getOrganization');
    });

    it('should create', () => {
      expect(auth).toBeDefined();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getOrganizationSpy).toHaveBeenCalled();

      expect(account.id).toEqual('123');
      expect(account.name).toEqual('Testy');
      expect(account.email).toEqual(null);
      expect(account.photoURL).toEqual(null);
    });
  });
});
