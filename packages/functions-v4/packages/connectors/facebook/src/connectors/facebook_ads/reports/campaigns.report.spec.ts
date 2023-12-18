import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsCampaignsReport} from './campaigns.report';
import {effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsCampaignsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsCampaignsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/campaigns.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async campaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'campaigns');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {
      ...config,
      fields: [
        'created_time',
        'adlabels',
        'bid_strategy',
        'buying_type',
        'effective_status',
        'name',
        'id',
        'objective',
        'start_time',
        'status',
      ],
      page: 1000,
    });

    expect(reportSpyOn).toHaveBeenCalledWith(
      '123456',
      [
        'created_time',
        'adlabels',
        'bid_strategy',
        'buying_type',
        'effective_status',
        'name',
        'id',
        'objective',
        'start_time',
        'status',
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
