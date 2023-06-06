import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokConnector} from '../tiktok.connector';
import {TikTokAdsPlacementReport} from './ads_placement.report';
import {tiktokAudience, TikTokReportDataConfig} from '../constants';
import {TikTokAPIClient} from '../../../api/tiktok.api';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import fs from 'fs';
import path from 'path';
import {paramsTest} from './_baseInsightsReports.spec';

describe('TikTokAdsPlacementReport', () => {
  const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokAdsPlacementReport;
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TikTokAdsPlacementReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads_placement', account_id: '123', page: 1};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ads_placementReport.json'))));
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
    new TikTokAdsPlacementReport(),
    () => setupMockReport(() => new DataResponse(data)),
    '',
    {type: 'ads_placement', account_id: '123', page: 1}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).not.toHaveProperty('placement');
    expect(res.data[0].real_time_result).toEqual(null);
    expect(res.data[0].placement_id).toEqual(tiktokAudience['placement_id'][data[0].dimensions.placement]);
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

    paramsTest.dimensions = '["advertiser_id","stat_time_day","placement"]';
    paramsTest.metrics =
      '["clicks","impressions","spend","conversion","real_time_conversion","result","real_time_result"]';

    expect(reportSpyOn).toHaveBeenCalledWith(paramsTest);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
