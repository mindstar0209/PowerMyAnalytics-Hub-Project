import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsConnector} from '../applesearchads.connector';
import {AppleSearchAdsAdGroupsReport} from './adgroups.report';
import {AppleSearchAdsReportDataConfig} from './base_insights.report';
import fs from 'fs';
import path from 'path';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

describe('AppleSearchAdsAdGroupsReport', () => {
  const account = {id: '123456', campaigns: {123: 'abc', 456: 'xyz'}} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsAdGroupsReport;
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AppleSearchAdsAdGroupsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'adgroups'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'adgroups_report.json'))));
  });

  it('should get correct reportQueries', async () => {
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
    new AppleSearchAdsAdGroupsReport(),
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

    const objectLength = Object.keys(res.data[0]).length;

    expect(objectLength).toBeGreaterThan(2);
    expect(res.data[0]).not.toHaveProperty('avgCPM');
    expect(res.data[0]).not.toHaveProperty('avgCPT');
    expect(res.data[0]).not.toHaveProperty('avgCPA');
    expect(res.data[0]).not.toHaveProperty('conversionRate');
  });

  it('should padding when no data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[1]).toHaveProperty('campaignId');
    expect(res.data[1]).toHaveProperty('adGroupId');
    expect(res.data[1].date).toEqual('2021-09-18');
    expect(res.data[2]).toHaveProperty('campaignId');
    expect(res.data[2]).toHaveProperty('adGroupId');
    expect(res.data[2].date).toEqual('2021-04-27');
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
