import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsImagesReport} from './images.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAPIClient} from '../../../api/facebook.api';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsImagesReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsImagesReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsImagesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'images', account: account.accounts![0].id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/images.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAPIClient {
      async images(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAPIClient() as unknown as FacebookAPIClient;
    jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'images');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new FacebookAdsImagesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    const first = res.data[0];
    expect(first.image_hash).toBeDefined();
    expect(first.image_url).toBeDefined();
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-page-2'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {after: 'next-page'}});

    expect(reportSpyOn).toHaveBeenCalledWith('456', expect.any(Array), {limit: 500}, 'next-page');

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should replace invalid hash', async () => {
    data[0].hash = 'EMPTY_CHILD_ATTACHMENTS_PLACEHOLDER';
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const image = res.data[0];

    expect(image.image_hash).toBeNull();
  });
});
