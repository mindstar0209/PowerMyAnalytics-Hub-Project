import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceConnector} from '../woocommerce.connector';
import {WooCommerceOrdersLineItemsReport, WooCommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import fs from 'fs';
import path from 'path';
import {WooCommerceAPIClient} from '../../../api/woocommerce.api';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';

describe('WooCommerceOrdersLineItemsReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceOrdersLineItemsReport;
  let dateRange: DateRange;
  let config: WooCommerceOrdersLineItemsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WooCommerceOrdersLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_line_items'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_line_items.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWooCommerceAPI {
      async ordersAndLineItemsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWooCommerceAPI() as unknown as WooCommerceAPIClient;
    jest.spyOn(WooCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'ordersAndLineItemsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WooCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WooCommerceOrdersLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date_created'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({line_items: [], orders: [], orders_dimensions: []}));
  });

  it('should aggregate orders report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders = await report.report(account, dateRange, config);
    const ordersData = orders.data.orders;

    expect(ordersData.length).toBeGreaterThan(0);
    expect(ordersData[0].date).toEqual('2022-04-26T20:01:29');
    expect(ordersData[0].order_id).toEqual(3856);
    expect(ordersData[0].total_refunds).toEqual(0); // TODO: test again

    if (data[0].line_items.length === 8) {
      expect(ordersData[0].quantity).toEqual(8);
    }

    if (data[0].refunds.length) {
      expect(orders.data.orders[0].total_refunds).toBeGreaterThan(0);
    }
  });

  it('should aggregate orders dimensions report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_dimensions = await report.report(account, dateRange, config);
    const ordersDimesionsData = orders_dimensions.data.orders_dimensions;

    if (data[0].billing) {
      expect(ordersDimesionsData[0].date).toEqual('2022-04-26T20:01:29');
      expect(ordersDimesionsData[0].order_id).toEqual(3856);
    }

    if (data[0].shipping) {
      expect(ordersDimesionsData[0].shipping.postcode).toEqual('46005');
      expect(ordersDimesionsData[0].shipping.country).toEqual('ES');
    }

    expect(orders_dimensions.data.orders_dimensions[0].ordered_by).toEqual('Guest'); // Guest or Customer will be inserted here if customer_id = 0
  });

  it('should aggregate line items report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const line_items = await report.report(account, dateRange, config);
    const lineItemsData = line_items.data.line_items;

    expect(lineItemsData.length).toBe(384);
    expect(lineItemsData[1].quantity).toBe(4);

    expect(lineItemsData[1].date).toEqual('2022-04-26T20:01:29');
    expect(lineItemsData[1].order_id).toEqual(3856);
    expect(lineItemsData[1].line_item_id).toEqual(2102);
    expect(lineItemsData[1].line_item_name).toEqual('Sardinillas en Aceite de Oliva Edición Limitada');
    expect(lineItemsData[1].line_item_total).toEqual('32.41');
    expect(lineItemsData[1].line_item_total_tax).toEqual('3.24');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({
      after: dateRange.start.toISOString(),
      before: dateRange.end.toISOString(),
      page: 1000,
      per_page: 100,
    });

    expect(res).toEqual(new DataResponse({orders: [], orders_dimensions: [], line_items: []}, extras));
  });
});
