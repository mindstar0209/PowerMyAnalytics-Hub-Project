import {PinterestAdsAnalyticsAdgroupsReport} from './analytics_adgroups.report';

describe('PinterestAdsAnalyticsAdgroupsReport', () => {
  let report: PinterestAdsAnalyticsAdgroupsReport;

  beforeEach(() => {
    report = new PinterestAdsAnalyticsAdgroupsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
