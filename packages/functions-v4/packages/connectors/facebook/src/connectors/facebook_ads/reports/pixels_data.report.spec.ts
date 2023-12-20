import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsPixelsDataReport} from './pixels_data.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {dayTime, weekTime} from '@pma/shared/utils/date/date';

describe('FacebookAdsPixelsDataReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsPixelsDataReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsPixelsDataReport();
    dateRange = {start: new Date(new Date().getTime() - weekTime - dayTime), end: new Date()};
    config = {type: 'pixels_data', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/pixels_data.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  it('should get empty queries', async () => {
    const queries = report.queries({...account, accounts: []} as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(firstFunc: CallableFunction, secondFunc: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async pixels(...args: any[]) {
        return firstFunc(...args);
      }

      async stats(...args: any[]) {
        return secondFunc(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'pixels');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsPixelsDataReport(),
    () =>
      setupMockReport(
        () => new DataResponse(data),
        () => new DataResponse([])
      ),
    undefined
  );

  it('should get an empty report', async () => {
    setupMockReport(
      () => new DataResponse([]),
      () => new DataResponse([])
    );

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(
      () => new DataResponse([{id: '123', name: 'test'}]),
      () => data
    );

    const res = await report.report(account, dateRange, config);
    const first = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(first.pixel_id).toEqual('123');
    expect(first.name).toEqual('test');
    expect(first.date).toEqual('2023-12-16');
    expect(Object.keys(first).length).toBeGreaterThan(2);
  });
});
