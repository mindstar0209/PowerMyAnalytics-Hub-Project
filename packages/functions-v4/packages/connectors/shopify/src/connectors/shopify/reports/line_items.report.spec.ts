import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyLineItemsReport} from './line_items.report';
import {ShopifyBaseReportConfig} from './_base.report';
import fs from 'fs';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyConnector} from '../shopify.connector';

describe('ShopifyLineItemsReport', () => {
  const account = {id: '123456'} as unknown as ShopifyAccount;

  let report: ShopifyLineItemsReport;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let reportSpy: jest.SpyInstance;
  let data: any[];

  beforeEach(() => {
    report = new ShopifyLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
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
    class MockShopifyAPIClient {
      async ordersAndLineItemsRequest(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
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
    new ShopifyLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get the correct values for the line item', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res[0].line_item_id).toEqual(12611666935971);
    expect(res[0].order_id).toEqual(5198501609635);
    expect(res[0].line_item_amount).toEqual(30);
    expect(res[0].line_item_gross_amount).toEqual(59.99999999999999);
    expect(res[0].line_item_taxes).toEqual(7.96);
    expect(res[0].line_item_discount).toEqual(-0);
    expect(res[0]).not.toHaveProperty('orders');
  });

  it('should build item return line', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;

    expect(res[5].line_item_amount).toEqual('26.00');
    expect(res[5].line_item_return).toEqual(-26);
    expect(res[5].line_item_total_amount).toEqual(-27.09);
  });

  it('should build shipping line', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = (await report.report(account, dateRange, config)).data;
    expect(res[6].orders).toEqual(1);
    expect(res[6].line_item_id).toEqual(4331582783651);
    expect(res[6].line_item_total_amount).toEqual(6.2);
    expect(res[6].line_item_discount).toEqual(0);
  });

  it('should get zero values for all fields except product price if order has only gift cards', async () => {
    setupMockReport(() => new DataResponse(data));
    data[0].line_items[0].gift_card = true;

    const res = (await report.report(account, dateRange, config)).data;
    expect(res[0].line_item_amount).toEqual(30);
    expect(res[0].line_item_discount).toEqual(0);
  });
});
