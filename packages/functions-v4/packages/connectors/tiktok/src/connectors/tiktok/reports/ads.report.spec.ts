import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokConnector} from '../tiktok.connector';
import {TikTokAdsReport} from './ads.report';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import * as fs from 'fs';
import path from 'path';
import {TikTokReportDataConfig} from './_baseInsightsReports';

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
    config = {type: 'ads', account_id: '123'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsReport.json'))));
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
    new TikTokConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TikTokAdsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'undefined',
    {type: 'ads', account_id: '123', page: {page: 1}}
  );

  it('should get ads live report (reach)', async () => {
    setupMockReport(() => new DataResponse(data));
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ads_LiveReport.json'))));
    config.fields = ['reach'];
    const res = await report.report(account, dateRange, config);

    expect(res.data[0].reach).toEqual('2337354');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: {page: 1000}});

    expect(reportSpyOn).toHaveBeenCalledWith(expect.objectContaining({page: 1000}));
    expect(res).toEqual(new DataResponse([], extras));
  });
});
