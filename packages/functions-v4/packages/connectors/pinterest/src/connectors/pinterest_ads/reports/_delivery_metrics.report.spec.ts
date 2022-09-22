import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAdsConnector} from '../pinterest_ads.connector';
import {PinterestAdsDeliveryMetricsReport, PinterestAdsDeliveryMetricsReportConfig} from './_delivery_metrics.report';

class MockPinterestAdsDeliveryMetricsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics';
  analyticsLevel = 'AD';
}

describe('PinterestAdsDeliveryMetricsReport', () => {
  let report: PinterestAdsDeliveryMetricsReport;
  let account: PinterestAccount;
  let dateRange: DateRange;
  let config: PinterestAdsDeliveryMetricsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockPinterestAdsDeliveryMetricsReport();
    account = {id: '123456'} as unknown as PinterestAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'analytics', advertiser_id: '123', attributions: '', conversion_report_time: ''};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // TODO: setup a mock response, spyOn the request or API method
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new PinterestAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockPinterestAdsDeliveryMetricsReport(),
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
