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
    'timezone'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({line_items: [], orders: [], orders_dimensions: []}));
  });

  it('should get orders line items report', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_line_items = await report.report(account, dateRange, config);

    expect(orders_line_items).toBeInstanceOf(DataResponse);
    expect(orders_line_items.data).toBeDefined();
    expect(orders_line_items.data.orders.length).toBeGreaterThan(0);
    expect(orders_line_items.data.orders_dimensions.length).toBeGreaterThan(0);
    expect(orders_line_items.data.line_items.length).toBeGreaterThan(0);
  });

  it('should aggregate orders report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders = await report.report(account, dateRange, config);

    expect(orders.data.orders.length).toBeGreaterThan(0);
    expect(orders.data.orders[0].date).toEqual('2022-04-26T20:01:29');
    expect(orders.data.orders[0].order_id).toEqual(3856);
    expect(orders.data.orders[0].total_refunds).toEqual(0);

    if (data[0].line_items.length === 8) {
      expect(orders.data.orders[0].quantity).toEqual(8);
    }

    if (data[0].refunds.length) {
      expect(orders.data.orders[0].total_refunds).toBeGreaterThan(0);
    }
  });

  it('should aggregate orders dimensions report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_dimensions = await report.report(account, dateRange, config);

    if (data[0].billing) {
      expect(orders_dimensions.data.orders_dimensions.length).toBeGreaterThan(0);
      expect(orders_dimensions.data.orders_dimensions[0].date).toEqual('2022-04-26T20:01:29');
      expect(orders_dimensions.data.orders_dimensions[0].order_id).toEqual(3856);
      expect(orders_dimensions.data.orders_dimensions[0].billing.first_name).toEqual('amparo');
      expect(orders_dimensions.data.orders_dimensions[0].billing.last_name).toEqual('casal');
      expect(orders_dimensions.data.orders_dimensions[0].billing.address_1).toEqual('burriana 28 pta 13');
      expect(orders_dimensions.data.orders_dimensions[0].billing.city).toEqual('valencia');
      expect(orders_dimensions.data.orders_dimensions[0].billing.state).toEqual('V');
      expect(orders_dimensions.data.orders_dimensions[0].billing.postcode).toEqual('46005');
      expect(orders_dimensions.data.orders_dimensions[0].billing.country).toEqual('ES');
      expect(orders_dimensions.data.orders_dimensions[0].billing.email).toEqual('amparocasal@gmail.com');
      expect(orders_dimensions.data.orders_dimensions[0].billing.phone).toEqual('610828313');
    }

    if (data[0].shipping) {
      expect(orders_dimensions.data.orders_dimensions[0].shipping_method).toEqual('Coste de envío (Envío gratuito)');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.first_name).toEqual('amparo');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.last_name).toEqual('casal');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.address_1).toEqual('burriana 28 pta 13');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.city).toEqual('valencia');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.state).toEqual('V');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.postcode).toEqual('46005');
      expect(orders_dimensions.data.orders_dimensions[0].shipping.country).toEqual('ES');
      expect(orders_dimensions.data.orders_dimensions[0].ordered_by).toEqual('Guest'); // Guest or Customer will be incerted here if customer_id = 0
    }
  });

  it('should aggregate line items report from orders line items report with correct fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const line_items = await report.report(account, dateRange, config);

    expect(line_items.data.line_items.length).toBe(384); // check the first line items array

    expect(line_items.data.line_items[0].date).toEqual('2022-04-26T20:01:29');
    expect(line_items.data.line_items[0].order_id).toEqual(3856);
    expect(line_items.data.line_items[0].line_item_id).toEqual(2101);
    expect(line_items.data.line_items[0].line_item_name).toEqual(
      'Ventresca de Bonito "Empaque Vasco" en Aceite de Oliva'
    );
    expect(line_items.data.line_items[0].line_item_total).toEqual('22.04');
    expect(line_items.data.line_items[0].line_item_total_tax).toEqual('2.20');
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
