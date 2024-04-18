import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonPerformanceKeywordsReport} from './performance_keywords.report';
import fs from 'fs';
import path from 'path';
import {setupMockStatusReport, testAmazonBaseReport} from './_basePerformanceReport.spec';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';
import {asyncGeneratorToArray} from '@pma/shared/utils/generator/generator';

describe('AmazonPerformanceKeywordsReport', () => {
  const account = {
    profiles: [{id: '123456', marketplaceId: 'APJ6JRA9NG5V4', type: 'seller'}],
    token: {region: 'na'},
  } as unknown as AmazonAdsAccount;

  let report: AmazonPerformanceKeywordsReport;
  let dateRange: DateRange;
  let config: AmazonAdsReportDataConfig;
  let data: any[];
  const reportInfo = 'mock';
  const reportStatus = {status: 'COMPLETED'};

  beforeEach(() => {
    report = new AmazonPerformanceKeywordsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'mock', profile_id: '123'} as AmazonAdsReportDataConfig;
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

  it('should create report sp', async () => {
    setupMockStatusReport(() => data);
    config.campaignType = 'sp';
    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    const resData = await asyncGeneratorToArray(res.data);

    expect(resData[0]).not.toHaveProperty('targetId');
    expect(resData[0]).not.toHaveProperty('targetingExpression');
    expect(resData[0]).toHaveProperty('keywordId');
    expect(resData[0]).toHaveProperty('keywordText');
  });

  it('should create report sb', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceKeywordsSbReport.json'))));
    setupMockStatusReport(() => data);
    config.campaignType = 'sb';
    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    const resData = await asyncGeneratorToArray(res.data);

    expect(resData[0]).not.toHaveProperty('targetId');
    expect(resData[0]).toHaveProperty('keywordId');
    expect(resData[0]).toHaveProperty('keywordText');
  });
});
