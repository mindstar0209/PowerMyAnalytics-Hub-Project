import {FacebookAdsAccountInsightsReport} from './account_insights.report';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import {testFacebookAdsBaseInsightsReport} from './_base.insights.report.spec';
import {FacebookAccount} from '../../../facebook.account';
import path from 'path';

describe('FacebookAdsAccountInsightsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsAccountInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsAccountInsightsReport();
  });

  describe('asyncReportData', () => {
    const data = dataFromFile(path.resolve(__dirname, 'test-assets/account_insights.json'));
    testFacebookAdsBaseInsightsReport(account, new FacebookAdsAccountInsightsReport(), data);
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('account');
  });
});
