import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceAdsReport} from './performance_ads.report';
import fs from 'fs';
import path from 'path';
import {testAmazonBaseReport} from './_basePerformanceReport.spec';

describe('AmazonPerformanceAdsReport', () => {
  const account = {profiles: [{id: '123456', type: 'seller'}]} as unknown as AmazonAdsAccount;
  let report: AmazonPerformanceAdsReport;
  let data: any[];

  beforeEach(() => {
    report = new AmazonPerformanceAdsReport();
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceAdsReport.json'))));
    testAmazonBaseReport(account, new AmazonPerformanceAdsReport(), data);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{campaignType: 'sb', profile_id: '123456'}]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{profile_id: '123456'}]);
  });
});
