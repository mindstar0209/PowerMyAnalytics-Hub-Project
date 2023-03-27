import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceConnector} from '../woocommerce.connector';
import {WoocommerceOrdersLineItemsReport, WoocommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import fs from 'fs';
import path from 'path';
import {WoocommerceAPIClient} from '../../../api/woocommerce.api';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';

describe('WoocommerceOrdersLineItemsReport', () => {
  const account = {id: '123456'} as unknown as WoocommerceAccount;

  let report: WoocommerceOrdersLineItemsReport;
  let dateRange: DateRange;
  let config: WoocommerceOrdersLineItemsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WoocommerceOrdersLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_line_items'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_line_items.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWoocommerceAPI {
      async ordersAndLineItemsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWoocommerceAPI() as unknown as WoocommerceAPIClient;
    jest.spyOn(WoocommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'ordersAndLineItemsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WoocommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WoocommerceOrdersLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({line_items: [], orders: [], orders_dimensions: []}));
  });

  it('shuold get orders line items report', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_line_items = await report.report(account, dateRange, config);

    console.log('orders_line_items', orders_line_items);
    expect(orders_line_items.data.line_items.length).toBeGreaterThan(0);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
