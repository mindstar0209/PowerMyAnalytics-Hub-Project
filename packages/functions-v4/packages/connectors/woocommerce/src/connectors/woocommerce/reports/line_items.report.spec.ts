import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceConnector} from '../woocommerce.connector';
import {WooCommerceLineItemsReport, WooCommerceLineItemsReportConfig} from './line_items.report';
import fs from 'fs';
import path from 'path';
import {WooCommerceAPIClient} from '../../../api/woocommerce.api';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';

describe('WooCommerceLineItemsReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceLineItemsReport;
  let dateRange: DateRange;
  let config: WooCommerceLineItemsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WooCommerceLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'line_items'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_line_items.json'))));
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{siteId: '123456'}]);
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
    new WooCommerceConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new WooCommerceLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should report line items', async () => {
    setupMockReport(() => new DataResponse(data));

    const lineItems = (await report.report(account, dateRange, config)).data;

    expect(lineItems[0].date).toEqual(data[0].date_created);
    expect(lineItems[0].order_id).toEqual(data[0].id);

    const lineItem = data[0].line_items[0];

    expect(lineItems[0].line_item_id).toEqual(lineItem.id);
    expect(lineItems[0].line_item_name).toEqual(lineItem.name);
    expect(lineItems[0].product_id).toBe(lineItem.product_id);
    expect(lineItems[0].quantity).toBe(lineItem.quantity);
    expect(lineItems[0].line_item_total).toEqual(Number(lineItem.total));
    expect(lineItems[0].line_item_total_tax).toEqual(Number(lineItem.total_tax));
  });
});
