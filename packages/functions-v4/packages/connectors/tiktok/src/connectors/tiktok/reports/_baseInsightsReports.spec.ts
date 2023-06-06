import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {arrayToString, insightsReportsParams, tiktokAdsMetrics, TikTokReportDataConfig} from '../constants';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {TikTokBaseInsightsReports} from './_baseInsightsReports';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {TikTokAccount} from '../../../tiktok.account';
import fs from 'fs';
import path from 'path';

export const paramsTest = {
  advertiser_id: '123',
  data_level: 'AUCTION_ADVERTISER',
  dimensions: '',
  end_date: '2022-04-27',
  metrics: arrayToString(tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id'])),
  page_size: 1000,
  report_type: 'AUDIENCE',
  start_date: '2021-04-27',
};

class MockTikTokDimensionsBaseReport extends TikTokBaseInsightsReports {
  type = 'mock';
  recordType = 'mock';

  buildData(data: DataResponse, start: string): void {
    super.defaultBuildData(data, start);
  }

  buildParams(config: TikTokReportDataConfig, dateRange: DateRange): insightsReportsParams {
    const params = {};
    return params as insightsReportsParams;
  }
}

describe('Base Insights Report', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokBaseInsightsReports;
  let data: any[];
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockTikTokDimensionsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'ads', account_id: '123', page: 1};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/adsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}, {account_id: '456'}]);
  });

  it('should always get empty queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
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

  it('should throw error Account not found', async () => {
    config.account_id = '12';
    setupMockReport(() => new DataResponse(data));
    await expect(report.report(account, dateRange, config)).rejects.toThrow('Ad account not found');
  });

  it('date should be start', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    expect(res.data[0].date).toEqual('2023-04-20');
    expect(res.data[1].date).toEqual('2021-04-20');
  });

  it('should get check metrics real time result', async () => {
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

  it('should padding the start and end date', async () => {
    setupMockReport(() => new DataResponse([]));
    config = {type: 'ads', account_id: '123'};
    const res = await report.report(account, dateRange, config);
    expect(res.data[0]).toEqual({date: '2023-04-20'});
    expect(res.data[1]).toEqual({date: '2023-05-22'});
  });
});
