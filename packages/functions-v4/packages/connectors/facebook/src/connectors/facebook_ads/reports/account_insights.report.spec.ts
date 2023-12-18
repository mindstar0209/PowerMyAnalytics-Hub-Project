import {FacebookAdsAccountInsightsReport} from './account_insights.report';

describe('FacebookAdsAccountInsightsReport', () => {
  let report: FacebookAdsAccountInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsAccountInsightsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('account');
  });
});
