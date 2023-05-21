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

describe('TikTokAdsReport', () => {
  const account = {id: '123456'} as unknown as TikTokAccount;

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

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTikTokAPI {
      async integrated(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTikTokAPI() as unknown as TikTokAPIClient;
    jest.spyOn(TikTokAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'integrated');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TikTokConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TikTokAdsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an ads report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    expect(res.data[0].date).toEqual('2021-04-27');
    expect(res.data[1].date).toEqual('2021-04-20');
    expect(res.data[0].real_time_result).toEqual('0');
    expect(res.data[1].real_time_result).toEqual(null);
    expect(res.data[0]).not.toHaveProperty('dimensions');
    expect(res.data[0]).not.toHaveProperty('metrics');
    expect(res.data[0].age).toEqual('o');
    expect(res.data[1].gender).toEqual(null);
  });

  it('should get an ads report reach', async () => {
    setupMockReport(() => new DataResponse(data));
    config.fields = ['reach'];
    const res = await report.report(account, dateRange, config);
    console.log(res.data[0]);
  });

  it('should padding the start and end date', async () => {
    setupMockReport(() => new DataResponse([]));
    config = {type: 'ads', account_id: '123'};
    const res = await report.report(account, dateRange, config);
    expect(res.data[0]).toEqual({date: '2021-04-27'});
    expect(res.data[1]).toEqual({date: '2022-04-27'});
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
