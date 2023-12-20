import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsPixelsListReport} from './pixels_list.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsPixelsListReport', () => {
  const account = {accounts: [{id: '3456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsPixelsListReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsPixelsListReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'pixels_list', account: '123'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/pixels_list.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '3456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async pixels(...args: any[]) {
        return func(...args);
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
    new FacebookAdsPixelsListReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get empty queries', async () => {
    const queries = report.queries({...account, accounts: []} as any);

    expect(queries).toEqual([]);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('123', [
      'name',
      'creation_time',
      'creator',
      'enable_automatic_matching',
      'id',
      'last_fired_time',
      'can_proxy',
    ]);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
