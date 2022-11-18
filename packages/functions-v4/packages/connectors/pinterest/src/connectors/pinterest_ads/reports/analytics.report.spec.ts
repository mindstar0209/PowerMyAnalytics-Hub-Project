import {PinterestAdsAnalyticsReport} from './analytics.report';

describe('PinterestAdsAnalyticsReport', () => {
  let report: PinterestAdsAnalyticsReport;

  beforeEach(() => {
    report = new PinterestAdsAnalyticsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
