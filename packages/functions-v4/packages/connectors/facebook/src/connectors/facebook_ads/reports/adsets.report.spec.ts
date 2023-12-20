import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsAdsetsReport} from './adsets.report';
import {effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsAdsetsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsAdsetsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsAdsetsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'adsets', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/ad_sets.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  it('should get empty queries', async () => {
    const queries = report.queries({...account, accounts: []} as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async adSets(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'adSets');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsAdsetsReport(),
    () => setupMockReport(() => data),
    undefined
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.adset_id).toEqual('6175269763847');
    expect(ad.click_attribution).toEqual(7);
    expect(ad.view_attribution).toEqual(1);
    expect(ad.adset_name).toEqual('GreekEaster2020');
    expect(ad.stop_time).toEqual('2020-04-13T00:00:00-0400');
    expect(ad.adset_budget_remaining).toEqual(5);
    expect(ad.adset_daily_budget).toEqual(4);
    expect(ad.adset_lifetime_budget).toEqual(1);
    expect(ad.adset_bid_amount).toEqual(0.5);
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('attribution_spec');
      expect(row).not.toHaveProperty('name');
      expect(row).not.toHaveProperty('budget_remaining');
      expect(row).not.toHaveProperty('daily_budget');
      expect(row).not.toHaveProperty('budget_remaining');
      expect(row).not.toHaveProperty('promoted_object.pixel_rule');
    });
  });

  it('should pass extras', async () => {
    const extras = [
      new PaginationComplexResponse({
        limit: 500,
        after:
          'QVFIUkFDNC1IUThWMUVCZAUwwbVhrOUg2bkltMk9UczdiQS1qbFhDd1ZA1V2lJYmtPM01fTXpYaGZAJQW5mWE5qNjd6Vk5WaFBjeUFVM1JnbFczbl9fM0p1elNB',
      }),
    ];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {
      ...config,
      fields: [
        'created_time',
        'campaign',
        'account_id',
        'adlabels',
        'adset_schedule',
        'bid_adjustments',
        'bid_strategy',
        'campaign_id',
        'configured_status',
        'creative_sequence',
      ],
      page: 1000,
    });
    expect(reportSpyOn).toHaveBeenCalledWith(
      '123456',
      [
        'created_time',
        'campaign',
        'account_id',
        'adlabels',
        'adset_schedule',
        'bid_adjustments',
        'bid_strategy',
        'campaign_id',
        'configured_status',
        'creative_sequence',
      ],
      {
        effective_status: effectiveStatus,
        limit: 100,
      },
      undefined
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
