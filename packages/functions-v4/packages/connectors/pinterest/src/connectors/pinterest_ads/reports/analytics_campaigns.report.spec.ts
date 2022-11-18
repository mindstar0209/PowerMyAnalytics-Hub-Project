import {PinterestAdsAnalyticsCampaignsReport} from './analytics_campaigns.report';

describe('PinterestAdsAnalyticsCampaignsReport', () => {
  let report: PinterestAdsAnalyticsCampaignsReport;

  beforeEach(() => {
    report = new PinterestAdsAnalyticsCampaignsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
