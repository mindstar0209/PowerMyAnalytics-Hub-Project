import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsAdsReport} from './ads.report';
import {effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsAdsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsAdsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsAdsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/ads.json'));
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
      async ads(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'ads');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsAdsReport(),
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
    expect(ad.ad_id).toEqual('6175269763447');
    expect(ad.ad_status).toEqual('ACTIVE');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('status');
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
      fields: ['status', 'creative', 'adset_id', 'preview_shareable_link', 'bid_amount', 'created_time', 'name'],
      page: {
        limit: 500,
      },
    });

    expect(reportSpyOn).toHaveBeenCalledWith(
      '123456',
      ['status', 'creative', 'adset_id', 'preview_shareable_link', 'bid_amount', 'created_time', 'name'],
      {
        effective_status: effectiveStatus,
        limit: 500,
      },
      undefined
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
