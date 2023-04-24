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
  const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_line_items.json'))));

  beforeEach(() => {
    report = new WooCommerceOrdersLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_line_items'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  it('should get empty report queries', async () => {
    expect(report.reportQueries(account as any)).toEqual([]);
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

  it('should get all orders and line items reports data', async () => {
    setupMockReport(() => new DataResponse(data));

    const reports = (await report.report(account, dateRange, config)).data;

    expect(reports.orders).toBeDefined();
    expect(reports.orders_dimensions).toBeDefined();
    expect(reports.line_items).toBeDefined();
  });

  it('should aggregate the orders report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const ordersData = (await report.report(account, dateRange, config)).data.orders;

    expect(ordersData[0].date).toEqual(data[0].date_created);
    expect(ordersData[0].order_id).toEqual(data[0].id);

    expect(ordersData[0].total_refunds).toEqual(0);
    expect(ordersData[0].quantity).toEqual(8);
  });

  it('should aggregate the orders dimensions report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const ordersDimensionsData = (await report.report(account, dateRange, config)).data.orders_dimensions;

    expect(ordersDimensionsData[0].date).toEqual(data[0].date_created);
    expect(ordersDimensionsData[0].order_id).toEqual(data[0].id);

    if (data[0].billing) {
      expect(ordersDimensionsData[0].billing.last_name).toEqual(data[0].billing.last_name);
      expect(ordersDimensionsData[0].billing.postcode).toEqual(data[0].billing.postcode);
    }

    if (data[0].shipping) {
      expect(ordersDimensionsData[0].shipping.first_name).toEqual(data[0].shipping.first_name);
      expect(ordersDimensionsData[0].shipping.city).toEqual(data[0].shipping.city);
    }

    expect(ordersDimensionsData[0].ordered_by).toEqual('Guest'); // Guest or Customer will be inserted here if customer_id = 0
  });

  it('should aggregate the line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const lineItemsData = (await report.report(account, dateRange, config)).data.line_items;

    expect(lineItemsData[0].date).toEqual(data[0].date_created);
    expect(lineItemsData[0].order_id).toEqual(data[0].id);

    const lineItem = data[0].line_items[0];

    expect(lineItemsData[0].line_item_id).toEqual(lineItem.id);
    expect(lineItemsData[0].line_item_name).toEqual(lineItem.name);
    expect(lineItemsData[0].product_id).toBe(lineItem.product_id);
    expect(lineItemsData[0].quantity).toBe(lineItem.quantity);
    expect(lineItemsData[0].line_item_total).toEqual(lineItem.total);
    expect(lineItemsData[0].line_item_total_tax).toEqual(lineItem.total_tax);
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
