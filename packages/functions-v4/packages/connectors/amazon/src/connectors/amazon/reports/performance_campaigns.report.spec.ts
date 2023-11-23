import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceCampaignsReport} from './performance_campaigns.report';
import fs from 'fs';
import path from 'path';
import {testAmazonBaseReport} from './_basePerformanceReport.spec';

describe('AmazonPerformanceCampaignsReport', () => {
  const account = {
    profiles: [{id: '123456', marketplaceId: 'APJ6JRA9NG5V4', type: 'seller'}],
    token: {region: 'na'},
  } as unknown as AmazonAdsAccount;
  let report: AmazonPerformanceCampaignsReport;
  let data: any[];

  beforeEach(() => {
    report = new AmazonPerformanceCampaignsReport();
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceCampaignsReport.json'))));
    testAmazonBaseReport(account, new AmazonPerformanceCampaignsReport(), data);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {campaignType: 'sp', profile_id: '123456'},
      {campaignType: 'sb', profile_id: '123456'},
      {campaignType: 'sd', profile_id: '123456', tactic: 'T00020'},
      {campaignType: 'sd', profile_id: '123456', tactic: 'T00030'},
    ]);
  });

  it('should not get sd campaign queries - profile do not have supported marketplaceId', async () => {
    const account = {
      profiles: [{id: '123456', type: 'seller'}],
    } as unknown as AmazonAdsAccount;
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {campaignType: 'sp', profile_id: '123456'},
      {campaignType: 'sb', profile_id: '123456'},
    ]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{profile_id: '123456'}]);
  });
});
