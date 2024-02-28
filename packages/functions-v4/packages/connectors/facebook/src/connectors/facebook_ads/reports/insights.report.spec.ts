import {FacebookAdsInsightsReport} from './insights.report';
import {insightsFields} from '../constants';
import {FacebookAccount} from '../../../facebook.account';
import path from 'path';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import {testFacebookAdsBaseInsightsReport} from './_base.insights.report.spec';

describe('FacebookAdsInsightsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsInsightsReport();
  });

  describe('asyncReportData', () => {
    const data = dataFromFile(path.resolve(__dirname, 'test-assets/insights.json'));
    testFacebookAdsBaseInsightsReport(account, new FacebookAdsInsightsReport(), data);
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level account', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('account');
  });

  it('should return insights Level ad', () => {
    const level = report.insightsLevel(['ad_id']);

    expect(level).toEqual('ad');
  });

  it('should return insights Level adset', () => {
    const level = report.insightsLevel(['adset_id', 'adset_name']);

    expect(level).toEqual('adset');
  });
  it('should return insights Level campaign', () => {
    const level = report.insightsLevel(['campaign_id', 'campaign_name']);

    expect(level).toEqual('campaign');
  });

  it('should return insights Level campaign for objective', () => {
    const level = report.insightsLevel(['objective']);

    expect(level).toEqual('campaign');
  });

  it('should return insights Level account for irrelevant fields', () => {
    const prefixesToRemove = ['ad_', 'adset_', 'campaign_', 'objective'];
    const filteredInsightsFields = insightsFields.filter(field => {
      return !prefixesToRemove.some(prefix => field.startsWith(prefix));
    });

    const level = report.insightsLevel(filteredInsightsFields);

    expect(level).toEqual('account');
  });
});
