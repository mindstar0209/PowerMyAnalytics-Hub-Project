import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokConnector} from '../tiktok.connector';
import {TikTokAdsReport} from './ads.report';
import {TikTokReportDataConfig} from '../constants';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import * as fs from 'fs';
import path from 'path';
import {paramsTest} from './_baseInsightsReports.spec';

describe('TikTokAdsReport', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokAdsReport;
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TikTokAdsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', account_id: '123', page: 1};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsReport.json'))));
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}, {account_id: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTikTokAPI {
      async insightsReports(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTikTokAPI() as unknown as TikTokAPIClient;
    jest.spyOn(TikTokAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'insightsReports');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TikTokConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TikTokAdsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    '',
    {type: 'ads', account_id: '123', page: 1}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].age).toEqual('0');
    expect(res.data[1].gender).toEqual(null);
  });

  it('should get ads live report (reach)', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ads_LiveReport.json'))));

    setupMockReport(() => new DataResponse(data));
    config.fields = ['reach'];
    const res = await report.report(account, dateRange, config);
    expect(res.data[0].reach).toEqual(data[0].metrics.reach);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    paramsTest.dimensions = '["ad_id","stat_time_day"]';
    paramsTest.data_level = 'AUCTION_AD';
    paramsTest.report_type = 'BASIC';

    expect(reportSpyOn).toHaveBeenCalledWith(paramsTest);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
