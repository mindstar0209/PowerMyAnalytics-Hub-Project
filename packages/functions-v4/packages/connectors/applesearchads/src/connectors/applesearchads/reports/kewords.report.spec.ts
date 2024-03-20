import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsConnector} from '../applesearchads.connector';
import {AppleSearchAdsReportDataConfig} from './base_insights.report';
import fs from 'fs';
import path from 'path';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';
import {AppleSearchAdsKeywordsReport} from './keywords.report';

describe('AppleSearchAdsKeywordsReport', () => {
  const account = {id: '123456', campaigns: {123: 'abc', 456: 'xyz'}} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsKeywordsReport;
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AppleSearchAdsKeywordsReport();
    dateRange = {start: new Date('2022-04-27'), end: new Date('2022-04-28')};
    config = {type: 'keywords', campaignId: '307784511'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'keywords_report.json'))));
  });

  it('should reportQueries', async () => {
    const res = report.reportQueries(account);

    expect(res).toEqual([
      {orgId: '123456', campaignId: '123'},
      {orgId: '123456', campaignId: '456'},
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAppleSearchAdsAPIClient extends AppleSearchAdsAPIClient {
      async insightsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAppleSearchAdsAPIClient(account) as unknown as AppleSearchAdsAPIClient;
    jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'insightsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AppleSearchAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AppleSearchAdsKeywordsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    const objectLength = Object.keys(data[1].granularity[0]).length;
    expect(objectLength).toBeGreaterThan(2);
    expect(res.data[2]).toHaveProperty('campaignId');
    expect(res.data[2]).toHaveProperty('adGroupId');
    expect(res.data[2]).toHaveProperty('orgId');
    expect(res.data[2]).toHaveProperty('keywordId');
    expect(res.data[2]).toHaveProperty('keyword');
    expect(res.data[2]).toHaveProperty('keywordStatus');
    expect(res.data[2]).toHaveProperty('keywordDisplayStatus');
    expect(res.data[2]).not.toHaveProperty('avgCPT');
    expect(res.data[2]).not.toHaveProperty('avgCPA');
    expect(res.data[2]).not.toHaveProperty('conversionRate');
  });

  it('should padding when no data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('campaignId');
    expect(res.data[0]).toHaveProperty('adGroupId');
    expect(res.data[0]).toHaveProperty('adGroupId');
    expect(res.data[0].date).toEqual('2022-04-27');
    expect(res.data[1]).toHaveProperty('campaignId');
    expect(res.data[1]).toHaveProperty('adGroupId');
    expect(res.data[1].date).toEqual('2022-04-28');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        selector: expect.objectContaining({
          pagination: expect.objectContaining({
            limit: 1000,
            offset: 1000,
          }),
        }),
      })
    );
    expect(res).toEqual(new DataResponse([]));
  });
});
