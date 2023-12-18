import {FacebookAdsInsightsReport} from './insights.report';
import {insightsFields} from '../constants';

describe('FacebookAdsInsightsReport', () => {
  let report: FacebookAdsInsightsReport;

  beforeEach(() => {
    report = new FacebookAdsInsightsReport();
  });
  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should return insights Level account', () => {
    const level = report.insightsLevel([]);

    expect(level).toEqual('account');
  });

  it('should return insights Level campaign for ad', () => {
    const level = report.insightsLevel(['ad_id']);

    expect(level).toEqual('ad');
  });

  it('should return insights Level campaign for adset', () => {
    const level = report.insightsLevel(['adset_id', 'adset_name']);

    expect(level).toEqual('adset');
  });
  it('should return insights Level campaign for campaign', () => {
    const level = report.insightsLevel(['campaign_id', 'campaign_name']);

    expect(level).toEqual('campaign');
  });

  it('should return insights Level campaign', () => {
    const level = report.insightsLevel(['objective_id', 'objective_name']);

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
