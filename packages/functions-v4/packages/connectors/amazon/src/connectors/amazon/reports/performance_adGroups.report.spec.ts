import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceAdGroupsReport} from './performance_adGroups.report';
import fs from 'fs';
import path from 'path';
import {testAmazonBaseReport} from './_basePerformanceReport.spec';

describe('AmazonPerformanceAdGroupsReport', () => {
  const account = {
    profiles: [{id: '123456', marketplaceId: 'APJ6JRA9NG5V4', type: 'seller'}],
    token: {region: 'na'},
  } as unknown as AmazonAdsAccount;
  let report: AmazonPerformanceAdGroupsReport;
  let data: any[];

  beforeEach(() => {
    report = new AmazonPerformanceAdGroupsReport();
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceAdGroupsReport.json'))));
    testAmazonBaseReport(account, new AmazonPerformanceAdGroupsReport(), data);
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

  it('should not get the sd campaign queries', async () => {
    const account = {
      profiles: [{id: '123456', type: 'seller'}], // profile do not have supported marketplaceId on sd campaigns
    } as unknown as AmazonAdsAccount;
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {campaignType: 'sp', profile_id: '123456'},
      {campaignType: 'sb', profile_id: '123456'},
    ]);
  });
});
