import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceConnector} from '../woocommerce.connector';
import {WoocommerceOrdersDimensionsReport, WoocommerceOrdersDimensionsReportConfig} from './orders_dimensions.report';

describe('WoocommerceOrdersDimensionsReport', () => {
  const account = {id: '123456'} as unknown as WoocommerceAccount;

  let report: WoocommerceOrdersDimensionsReport;
  let dateRange: DateRange;
  let config: WoocommerceOrdersDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WoocommerceOrdersDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_dimensions'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // TODO: setup a mock response, spyOn the request or API method
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WoocommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WoocommerceOrdersDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('shuold get orders dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_dimensions = await report.report(account, dateRange, config);

    console.log('orders_dimensions', orders_dimensions);
    expect(orders_dimensions.data.orders_dimensions.length).toBeGreaterThan(0);
  });

  // it('should pass extras', async () => {
  //   const extras = [new PaginationComplexResponse(2000)];
  //
  //   const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
  //
  //   const res = await report.report(account, dateRange, {...config, page: 1000});
  //
  //   expect(reportSpyOn).toHaveBeenCalledWith(1000);
  //
  //   expect(res).toEqual(new DataResponse([], extras));
  // });
});
