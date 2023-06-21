import {CampaignMonitorAPIClient} from './campaignmonitor.api';
import {CampaignMonitorAccount} from '../campaignmonitor.account';

describe('CampaignMonitor API', () => {
  const account = {} as CampaignMonitorAccount;

  let client: CampaignMonitorAPIClient;
  beforeEach(() => {
    client = new CampaignMonitorAPIClient(account);
  });

  // TODO: test API methods
});
