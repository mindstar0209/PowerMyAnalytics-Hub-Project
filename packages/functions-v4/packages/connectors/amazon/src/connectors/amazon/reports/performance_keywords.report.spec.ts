import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceKeywordsReport} from './performance_keywords.report';
import fs from 'fs';
import path from 'path';
import {testAmazonBaseReport} from './_basePerformanceReport.spec';

describe('AmazonPerformanceKeywordsReport', () => {
  const account = {
    profiles: [{id: '123456', marketplaceId: 'APJ6JRA9NG5V4', type: 'seller'}],
    token: {region: 'na'},
  } as unknown as AmazonAdsAccount;
  let report: AmazonPerformanceKeywordsReport;
  let data: any[];

  beforeEach(() => {
    report = new AmazonPerformanceKeywordsReport();
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceKeywordsReport.json'))));
    testAmazonBaseReport(account, new AmazonPerformanceKeywordsReport(), data);
  });

  it('should get the correct queries', async () => {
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
