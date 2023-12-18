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
    data = [];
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

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {
      ...config,
      fields: [
        'campaign_id',
        'adset_id',
        'date_start',
        'impressions',
        'spend',
        'reach',
        'frequency',
        'objective',
        'actions',
        'action_values',
      ],
      page: 1000,
    });

    expect(reportSpyOn).toHaveBeenCalledWith(
      '123456',
      [
        'campaign_id',
        'adset_id',
        'date_start',
        'impressions',
        'spend',
        'reach',
        'frequency',
        'objective',
        'actions',
        'action_values',
      ],
      {
        action_breakdowns: '',
        breakdowns: '',
        level: 'base',
        time_increment: '1',
        time_range: {since: '2021-04-27', until: '2022-04-27'},
        use_unified_attribution_setting: 'true',
      }
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
