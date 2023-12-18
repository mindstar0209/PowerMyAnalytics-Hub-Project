import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsCreativesReport} from './creatives.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsCreativesReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsCreativesReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsCreativesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'creatives', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/creatives.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async adCreatives(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'adCreatives');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsCreativesReport(),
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
        'name',
        'title',
        'body',
        'object_type',
        'object_url',
        'status',
        'object_id',
        'object_story_id',
        'effective_object_story_id',
        'url_tags',
      ],
      page: 1000,
    });

    expect(reportSpyOn).toHaveBeenCalledWith(
      '123456',
      [
        'name',
        'title',
        'body',
        'object_type',
        'object_url',
        'status',
        'object_id',
        'object_story_id',
        'effective_object_story_id',
        'url_tags',
      ],
      {limit: 500},
      undefined
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
