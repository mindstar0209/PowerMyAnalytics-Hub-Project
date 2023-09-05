import {CampaignMonitorAuth} from './campaignmonitor.auth';
import {CampaignMonitorAPIClient} from '../api/campaignmonitor.api';

class MockCampaignMonitorAPI {
  async getClients() {
    return [
      {
        name: 'Testy The Tester',
        id: 'testy@testerson-com',
      },
      {
        campaigns: ['191919191919191991919191'],
        currency: 'USD',
        id: 'testy@testerson-com',
        name: 'Testy',
        email: 'testy@testerson.com',
        journeys: ['292929292929929292922929292'],
        lists: ['393939393939393939393939393', '494949494949494949494949494'],
        segments: ['595959595959595959595959595', '696969696969696969696969696'],
      },
    ];
  }

  async getPrimaryContact() {
    return {EmailAddress: 'testy@testerson.com'};
  }

  async getPrimaryDetails(email: string) {
    return {
      EmailAddress: 'testy@testerson.com',
      Name: 'Testy Test',
      Status: 'Active',
    };
  }
}

describe('CampaignMonitorAuth', () => {
  let auth: CampaignMonitorAuth;

  let api: CampaignMonitorAPIClient;

  beforeAll(() => {
    api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => CampaignMonitorAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getPrimaryContactSpy: jest.SpyInstance;
    let getPrimaryDetailsSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new CampaignMonitorAuth();
      getClientSpy = jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
      getPrimaryContactSpy = jest.spyOn(api, 'getPrimaryContact');
      getPrimaryDetailsSpy = jest.spyOn(api, 'getPrimaryDetails');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object using Oauth', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getPrimaryContactSpy).toHaveBeenCalled();
      expect(getPrimaryDetailsSpy).toHaveBeenCalledWith('testy@testerson.com');

      expect(account).toEqual({
        email: 'testy@testerson.com',
        id: 'testy@testerson.com',
        name: 'Testy Test',
        photoURL: null,
      });
    });

    it('should get the correct account object using API key', async () => {
      auth = new CampaignMonitorAuth();
      const token = {apiKey: 'SlAV32hkKG', name: 'Testy Test'};
      const account = await auth.account(token);

      expect(getClientSpy).toHaveBeenCalled();
      expect(getPrimaryContactSpy).toHaveBeenCalled();
      expect(getPrimaryDetailsSpy).toHaveBeenCalledWith('testy@testerson.com');

      expect(account).toEqual({
        id: 'c4e7403d3fcd23100f6aa2820655d847',
        name: 'Testy Test',
        email: null,
        photoURL: null,
      });
    });
  });
});
