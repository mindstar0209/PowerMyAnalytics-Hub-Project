import {PinterestAdsAnalyticsAdvertiserReport} from './analytics_advertiser.report';

describe('PinterestAdsAnalyticsAdvertiserReport', () => {
  let report: PinterestAdsAnalyticsAdvertiserReport;

  beforeEach(() => {
    report = new PinterestAdsAnalyticsAdvertiserReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
