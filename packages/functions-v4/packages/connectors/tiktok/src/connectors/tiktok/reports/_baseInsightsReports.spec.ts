import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {TikTokAdsInsightsReportConfig, TikTokBaseInsightsReports} from './_baseInsightsReports';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {TikTokAccount} from '../../../tiktok.account';
import fs from 'fs';
import path from 'path';

class MockTikTokDimensionsBaseReport extends TikTokBaseInsightsReports {
  type = 'mock';

  report_type = 'mock';
  data_level = 'mock';
  dimensions = ['mock'];
  metrics = ['mock'];
}

describe('Base Insights Report', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokBaseInsightsReports;
  let data: any[];
  let dateRange: DateRange;
  let config: TikTokAdsInsightsReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockTikTokDimensionsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'ads', account_id: '123'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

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

  it('should throw unrecoverable error when subaccount is not found', async () => {
    config.account_id = '12';
    setupMockReport(() => new DataResponse(data));
    await expect(report.report(account, dateRange, config)).rejects.toThrow('Ad account not found');
  });

  it('date should get dimensions date', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    expect(res.data[0].date).toEqual('2023-04-20');
    expect(res.data[1].date).toEqual('2021-04-20');
  });

  it('should get metrics real time result', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].real_time_result).toEqual('0');
    expect(res.data[1].real_time_result).toEqual(null);
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).not.toHaveProperty('dimensions');
    expect(res.data[0]).not.toHaveProperty('metrics');
  });

  it('should have padding when live request', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[data.length - 1].date).toEqual('2023-04-20');
    expect(res.data[data.length - 2].date).toEqual('2021-04-20');
  });

  it('should get an empty report return only padding', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toEqual(2);
  });

  it('padding should be avoided in non-live requests', async () => {
    setupMockReport(() => new DataResponse([]));
    config.page = '1';

    const res = await report.report(account, dateRange, config);

    expect(res.data).toEqual([]);
  });
});
