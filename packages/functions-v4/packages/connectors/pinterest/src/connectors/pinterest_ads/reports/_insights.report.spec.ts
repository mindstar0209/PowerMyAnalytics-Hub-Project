import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAdsConnector} from '../pinterest_ads.connector';
import {PinterestAdsInsightsReport, PinterestAdsInsightsReportConfig} from './_insights.report';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import {PinterestAuth} from '../../../auth/pinterest.auth';

class MockPinterestAdsInsightsReport extends PinterestAdsInsightsReport {
  type = 'ads';
  idKey = 'ad_id';
  dateFields = ['created_time', 'updated_time'];
  deleteFields = ['tracking_urls', 'rejected_reasons', 'rejection_labels'];
}

describe('PinterestAdsInsightsReport', () => {
  let report: PinterestAdsInsightsReport;
  let account: PinterestAccount;
  let dateRange: DateRange;
  let config: PinterestAdsInsightsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockPinterestAdsInsightsReport();
    account = {
      id: '123456',
      advertisers: [{id: '123456', name: 'Test Advertiser', currency: 'ILS'}],
    } as unknown as PinterestAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', advertiser_id: '123'};

    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{advertiser_id: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockPinterestAPIClient {
      async insights(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockPinterestAPIClient() as unknown as PinterestAPIClient;
    jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'insights');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new PinterestAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockPinterestAdsInsightsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({bookmark: 'testToken'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {bookmark: 'testToken'}});

    expect(reportSpyOn).toHaveBeenCalledWith('123', 'ads', {bookmark: 'testToken', page_size: 250});

    expect(res).toEqual(new DataResponse([], extras));
  });
});
