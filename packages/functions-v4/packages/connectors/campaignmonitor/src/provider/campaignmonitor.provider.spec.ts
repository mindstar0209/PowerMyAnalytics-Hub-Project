import {CampaignMonitorProvider} from './campaignmonitor.provider';

describe('CampaignMonitor Provider', () => {
  let provider: CampaignMonitorProvider;

  beforeEach(() => {
    provider = new CampaignMonitorProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
