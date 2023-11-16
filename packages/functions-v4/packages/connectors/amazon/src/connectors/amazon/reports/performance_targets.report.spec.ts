import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceTargetsReport} from './performance_targets.report';
import fs from 'fs';
import path from 'path';
import {testAmazonBaseReport} from './_basePerformanceReport.spec';

describe('AmazonPerformanceTargetsReport', () => {
  const account = {
    profiles: [{id: '123456', marketplaceId: 'APJ6JRA9NG5V4', type: 'seller'}],
    token: {region: 'na'},
  } as unknown as AmazonAdsAccount;
  let report: AmazonPerformanceTargetsReport;
  let data: any[];

  beforeEach(() => {
    report = new AmazonPerformanceTargetsReport();
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceTargetsReport.json'))));
    testAmazonBaseReport(account, new AmazonPerformanceTargetsReport(), data);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{campaignType: 'sp', profile_id: '123456'}]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{profile_id: '123456'}]);
  });
});
