import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsConnector} from '../applesearchads.connector';
import {AppleSearchAdsCampaignsDimensionsReport} from './campaigns_dimensions.report';
import {AppleSearchAdsReportDataConfig} from './base_dimensions.report';
import fs from 'fs';
import path from 'path';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

describe('AppleSearchAdsCampaignsDimensionsReport', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsCampaignsDimensionsReport;
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AppleSearchAdsCampaignsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns_dimensions'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaigns_dimension.json'))));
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
    new AppleSearchAdsCampaignsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].budgetOrders).toEqual('');
    expect(res.data[0].servingStateReasons).toEqual('PAUSED_BY_USER,APP_NOT_LINKED_TO_CAMPAIGN_GROUP');
    expect(res.data[0].countriesOrRegions).toEqual('DE');
    expect(res.data[0].supplySources).toEqual('APPSTORE_SEARCH_RESULTS');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('campaigns/find', {pagination: {limit: 1000, offset: 1000}});

    expect(res).toEqual(new DataResponse([], extras));
  });
});
