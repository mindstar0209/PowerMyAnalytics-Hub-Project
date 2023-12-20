import {FacebookAdsBaseInsightsReport} from './_base.insights.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsReportDataConfig} from '../constants';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {monthTime, toShortISO} from '@pma/shared/utils/date/date';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

class MockFacebookAdsBaseInsightsReport extends FacebookAdsBaseInsightsReport {
  insightsLevel(fields: string[]): string {
    return 'base';
  }
}

describe('FacebookAdsBaseInsightsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: MockFacebookAdsBaseInsightsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockFacebookAdsBaseInsightsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'base', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/insights.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456', action_attribution_setting: null}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async insights(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'insights');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockFacebookAdsBaseInsightsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new AsyncDataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse([]));
  });

  it('should get an empty report data when to early start date', async () => {
    function setupMockReport(func: CallableFunction) {
      class MockFacebookAdsAPIClient {
        async insights(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
      jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
      return jest.spyOn(api, 'insights');
    }

    setupMockReport(() => new DataResponse([]));

    const res = await report.report(
      account,
      {
        start: new Date(new Date().getTime() - 37 * monthTime - 2),
        end: new Date(new Date().getTime() - 37 * monthTime - 1),
      },
      config
    );

    expect(res).toEqual(
      new DataResponse([
        {date: toShortISO(new Date(new Date().getTime() - 37 * monthTime))},
        {date: toShortISO(new Date(new Date().getTime() - 37 * monthTime - 1))},
      ])
    );
  });

  it('should get an empty async report data', async () => {
    function setupMockReport(func: CallableFunction) {
      class MockFacebookAdsAPIClient {
        async asyncReportData(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
      jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
      return jest.spyOn(api, 'asyncReportData');
    }

    setupMockReport(() => new DataResponse([]));

    const res = await report.asyncReportData(account, dateRange, config, '123', 'READY');

    expect(res).toEqual(new DataResponse([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]));
  });

  it('should get an expected async report data', async () => {
    function setupMockReport(func: CallableFunction) {
      class MockFacebookAdsAPIClient {
        async asyncReportData(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
      jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
      return jest.spyOn(api, 'asyncReportData');
    }

    setupMockReport(() => new DataResponse(data));

    const res = await report.asyncReportData(account, dateRange, config, '123', 'READY');
    const first = res.data[0];

    expect(first.date).toEqual('2023-12-16T00:00:00.000Z');
    expect(first.month).toEqual('202312');
    expect(Object.keys(first).length).toBeGreaterThan(2);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-link-2'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {
      ...config,
      page: {after: 'next-link'},
    });

    expect(reportSpyOn).toHaveBeenCalledWith('123456', expect.any(Array), {
      action_breakdowns: '',
      breakdowns: '',
      level: 'base',
      time_increment: '1',
      time_range: {since: toShortISO(dateRange.start), until: toShortISO(dateRange.end)},
      use_unified_attribution_setting: 'true',
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
