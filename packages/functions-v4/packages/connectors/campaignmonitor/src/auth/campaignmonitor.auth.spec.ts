import {CampaignMonitorAuth} from './campaignmonitor.auth';
import {CampaignMonitorAPIClient} from '../api/campaignmonitor.api';

class MockCampaignMonitorAPI {
  async getClients() {
    return [
      {
        name: 'Power My Analytics',
        id: '6a15598527185158b2690e852073291a',
      },
      // {
      //   campagns: [
      //     '191919191919191991919191',
      //   ],
      //   currency: 'USD',
      //   id: '123',
      //   name: 'Testy',
      //   email: 'testy@testerson.com',
      //   journeys: [
      //     '292929292929929292922929292'
      //   ],
      //   lists: [
      //     '393939393939393939393939393',
      //     '494949494949494949494949494',
      //   ],
      //   segments: [
      //     '595959595959595959595959595',
      //     '696969696969696969696969696',
      //   ]
      // }
    ];
  }

  async getPrimaryContact() {
    return {EmailAddress: 'chris.araldi@powermyanalytics.com'};
  }

  async getPrimaryDetails(email: string) {
    return {
      EmailAddress: 'chris.araldi@powermyanalytics.com',
      Name: 'Chris Araldi',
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

  // beforeEach(() => {
  //   api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
  //   auth = new CampaignMonitorAuth();
  // });

  it('should throw error for missing account token', () => {
    expect(() => CampaignMonitorAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let getClientsSpy: jest.SpyInstance;
    let getPrimaryContactSpy: jest.SpyInstance;
    let getPrimaryDetailsSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new CampaignMonitorAuth();
      getClientSpy = jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
      getClientsSpy = jest.spyOn(api, 'getClients');
      getPrimaryContactSpy = jest.spyOn(api, 'getPrimaryContact');
      getPrimaryDetailsSpy = jest.spyOn(api, 'getPrimaryDetails');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(getClientsSpy).toHaveBeenCalled();
      expect(getPrimaryContactSpy).toHaveBeenCalled();
      expect(getPrimaryDetailsSpy).toHaveBeenCalledWith('chris.araldi@powermyanalytics.com');

      expect(account).toEqual({});
    });
  });
});
