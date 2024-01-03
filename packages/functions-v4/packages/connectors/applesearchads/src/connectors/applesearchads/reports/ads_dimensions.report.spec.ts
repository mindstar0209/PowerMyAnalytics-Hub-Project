import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsConnector} from '../applesearchads.connector';
import {AppleSearchAdsAdsDimensionsReport} from './ads_dimensions.report';
import {AppleSearchAdsReportDataConfig} from './base_dimensions.report';
import fs from 'fs';
import path from 'path';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

describe('AppleSearchAdsAdsDimensionsReport', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsAdsDimensionsReport;
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AppleSearchAdsAdsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads_dimensions'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ads_dimension_report.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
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
    new AppleSearchAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AppleSearchAdsAdsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
