import {FacebookAdsCampaignInsightsReport} from './campaign_insights.report';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import {testFacebookAdsBaseInsightsReport} from './_base.insights.report.spec';
import {FacebookAccount} from '../../../facebook.account';
import path from 'path';

describe('FacebookAdsCampaignInsightsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsCampaignInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsCampaignInsightsReport();
  });

  describe('asyncReportData', () => {
    const data = dataFromFile(path.resolve(__dirname, 'test-assets/campaigns_insights.json'));
    testFacebookAdsBaseInsightsReport(account, new FacebookAdsCampaignInsightsReport(), data);
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('campaign');
  });
});
