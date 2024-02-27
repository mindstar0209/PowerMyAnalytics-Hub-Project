import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsConnector} from '../applesearchads.connector';
import {AppleSearchAdsDimensionsReportDataConfig} from './base_dimensions.report';
import {AppleSearchAdsAdGroupsDimensionsReport} from './adgroups_dimensions.report';
import fs from 'fs';
import path from 'path';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

describe('AppleSearchAdsAdGroupsDimensionsReport', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsAdGroupsDimensionsReport;
  let dateRange: DateRange;
  let config: AppleSearchAdsDimensionsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AppleSearchAdsAdGroupsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'adgroups_dimensions'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'adgroups_dimension.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{orgId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAppleSearchAdsAPIClient extends AppleSearchAdsAPIClient {
      async dimensionsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAppleSearchAdsAPIClient(account) as unknown as AppleSearchAdsAPIClient;
    jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'dimensionsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AppleSearchAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AppleSearchAdsAdGroupsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    expect(res.data[0].age).toEqual('45-54');
    expect(res.data[0]).toHaveProperty('gender');
    expect(res.data[0]).toHaveProperty('country');
    expect(res.data[0]).toHaveProperty('deviceClass');
    expect(res.data[0]).toHaveProperty('appDownloaders_included');
    expect(res.data[0]).toHaveProperty('appDownloaders_excluded');
    expect(res.data[0]).not.toHaveProperty('id');
    expect(res.data[0]).not.toHaveProperty('name');
    expect(res.data[0].servingStateReasons).toEqual('AD_GROUP_PAUSED_BY_USER');
  });
});
