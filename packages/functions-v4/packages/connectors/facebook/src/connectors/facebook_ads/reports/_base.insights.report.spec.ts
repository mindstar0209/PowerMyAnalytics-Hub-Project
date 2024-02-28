import {FacebookAdsBaseInsightsReport} from './_base.insights.report';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAdsReportDataConfig} from '../constants';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {FacebookAPIClient} from '../../../api/facebook.api';
import {FacebookAuth} from '../../../auth/facebook.auth';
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
  type = 'base';

  insightsLevel(fields: string[]): string {
    return 'base';
  }
}

describe('FacebookAdsBaseInsightsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: MockFacebookAdsBaseInsightsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockFacebookAdsBaseInsightsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'base', account: account.accounts![0].id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/insights.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456', action_attribution_setting: null}]);
  });

  it('should get an empty report data when to early start date', async () => {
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

  it('should return "true" if report status is "Job Completed"', async () => {
    setupMockReport(() => ({async_status: 'Job Completed'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toEqual(true);
  });

  it('should return "false" if report status is other than "Job Completed" or "Job Failed', async () => {
    setupMockReport(() => ({async_status: 'Job Not Run Yet'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toEqual(false);
  });

  it('should get an empty async report data', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.asyncReportData(account, dateRange, config, '123', 'Job Completed');

    expect(res).toEqual(new DataResponse([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]));
  });

  it('should get an expected async report data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.asyncReportData(account, dateRange, config, '123', 'Job Completed');
    const first = res.data[0];

    expect(first.month).toEqual('202312');
    expect(first.reach).toEqual('733');
    expect(first.actions_raw).toBeDefined();
    expect(Object.keys(first).length).toBeGreaterThan(2);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-link-2'})];

    setupMockReport(() => new DataResponse([], extras));

    const res = await report.asyncReportData(
      account,
      dateRange,
      {
        ...config,
        page: {after: 'next-link'},
      },
      undefined,
      undefined
    );

    expect(res.extras).toEqual(extras);
  });
});

function setupMockReport(func: CallableFunction) {
  class MockFacebookAPIClient {
    async insights(...args: any[]) {
      return func(...args);
    }

    async getReportStatus(...args: any[]) {
      return func(...args);
    }

    async downloadReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockFacebookAPIClient() as unknown as FacebookAPIClient;
  jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'downloadReport');
}

export function testFacebookAdsBaseInsightsReport(account: FacebookAccount, report: any, data: any) {
  const api = new FacebookAPIClient(account) as unknown as FacebookAPIClient;

  jest.spyOn(report, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
  jest.spyOn(report, 'asyncReportStatus').mockResolvedValue({async_status: 'Job Completed'});
  jest.spyOn(api, 'downloadReport').mockResolvedValue(new DataResponse(data));

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    report,
    () => setupMockStatusReport(() => new DataResponse(data))
  );
}

export function setupMockStatusReport(func: CallableFunction) {
  class MockFacebookAPI {
    async getReportStatus(...args: any[]) {
      return func(...args);
    }
    async downloadReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockFacebookAPI() as unknown as FacebookAPIClient;
  jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
  jest.spyOn(api, 'getReportStatus');
}
