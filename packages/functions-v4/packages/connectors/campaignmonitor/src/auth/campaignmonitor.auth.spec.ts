import {CampaignMonitorAuth} from './campaignmonitor.auth';
import {CampaignMonitorAPIClient} from '../api/campaignmonitor.api';

class MockCampaignMonitorAPI {
  async getPrimaryContact() {
    return {
      id: '123',
      name: 'Testy',
      email: 'Testy@test.com',
    };
  }
}
describe('CampaignMonitorAuth', () => {
  let auth: CampaignMonitorAuth;

  let api: CampaignMonitorAPIClient;

  // beforeAll(() => {
  //   api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
  // });

  beforeEach(() => {
    api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    auth = new CampaignMonitorAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => CampaignMonitorAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    // let getClientSpy: jest.SpyInstance;
    // let getClientsSpy: jest.SpyInstance;
    // let getPrimaryContactSpy: jest.SpyInstance;
    // let getPrimaryDetailsSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new CampaignMonitorAuth();
      // getClientSpy = jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
      // getClientsSpy = jest.spyOn(api, 'getClients');
      // getPrimaryContactSpy = jest.spyOn(api, 'getPrimaryContact');
      // getPrimaryDetailsSpy = jest.spyOn(api, 'getPrimaryDetails');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      // expect(getClientSpy).toHaveBeenCalled();
      // expect(getClientsSpy).toHaveBeenCalled();
      // expect(getPrimaryContactSpy).toHaveBeenCalled();
      // expect(getPrimaryDetailsSpy).toHaveBeenCalledWith('Testy@test.com');

      expect(account).toEqual({});
    });
  });
});
