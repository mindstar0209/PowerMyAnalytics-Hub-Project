import {FacebookAdsCampaignInsightsReport} from './campaign_insights.report';

describe('FacebookAdsCampaignInsightsReport', () => {
  let report: FacebookAdsCampaignInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsCampaignInsightsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('campaign');
  });
});
