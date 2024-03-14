import {HubspotUtmCampaignReport} from './utm_campaign.report';

describe('HubspotUtmCampaignReport', () => {
  let report: HubspotUtmCampaignReport;

  beforeEach(() => {
    report = new HubspotUtmCampaignReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
