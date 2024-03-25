import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersReport} from './orders.report';
import {ShopifyBaseReportConfig} from './_base.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyConnector} from '../shopify.connector';
import * as fs from 'fs';
import path from 'path';

describe('ShopifyOrdersReport', () => {
  const account = {id: '123456'} as unknown as ShopifyAccount;

  let report: ShopifyOrdersReport;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new ShopifyOrdersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersAndLineItemsReport.json'))));
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{shop_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClientAPIClient extends ShopifyAPIClient {
      async ordersAndLineItemsRequest(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClientAPIClient(account) as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'ordersAndLineItemsRequest');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShopifyConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new ShopifyOrdersReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report with VAT inconsiderate', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res[0].order_discount_amount).toEqual(-0);
    expect(res[0].order_discount_amount).toEqual(-0);
    expect(res[0].order_total_discount_amount).toEqual(-0);
    expect(res[0].order_shipping_amount).toEqual(7.5);
    expect(res[0].subtotalLineItemsQuantity).toEqual(4);
    expect(res[0].order_gross_amount).toEqual(52.5);
    expect(res[0].order_net_amount).toEqual(52.5);
    expect(res[0].order_refunded_amount).toEqual(0);
    expect(res[0].order_tax_amount).toEqual(3.98);
  });

  it('should get report with VAT considerate', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res[1].order_total_discount_amount).toEqual(-5.12);
    expect(res[1].order_shipping_amount).toEqual(5.95);
    expect(res[1].order_gross_amount).toEqual(31.119999999999994);
    expect(res[1].order_net_amount).toEqual(25.999999999999993);
  });

  it('should not build data if order includes only gift cards', async () => {
    setupMockReport(() => new DataResponse(data));
    data[0].line_items[0].gift_card = true;
    data[0].line_items[1].gift_card = true;

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toEqual({
      date: '2023-11-14T18:59:13',
      entity_id: 5198501609635,
      order_discount_amount: 0,
      order_gross_amount: 0,
      order_id: 5198501609635,
      order_net_amount: 0,
      order_refunded_amount: 0,
      order_shipping_amount: 0,
      order_tax_amount: 0,
      order_total_amount: 0,
      order_total_tip_received: 0,
      order_total_discount_amount: 0,
      orders: 0,
    });
  });
});
