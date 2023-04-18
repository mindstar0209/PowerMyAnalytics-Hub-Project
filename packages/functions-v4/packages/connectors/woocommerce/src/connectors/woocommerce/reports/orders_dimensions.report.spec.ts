import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceConnector} from '../woocommerce.connector';
import {WooCommerceOrdersDimensionsReport, WooCommerceOrdersDimensionsReportConfig} from './orders_dimensions.report';
import fs from 'fs';
import path from 'path';
import {WooCommerceAPIClient} from '../../../api/woocommerce.api';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';

describe('WoocommerceOrdersDimensionsReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceOrdersDimensionsReport;
  let dateRange: DateRange;
  let config: WooCommerceOrdersDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WooCommerceOrdersDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_dimensions'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_line_items.json'))));
  });

  it('should get the correct queries', async () => {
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
    new WooCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WooCommerceOrdersDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'timezone'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('shuold get orders dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const orders_dimensions = await report.report(account, dateRange, config);

    expect(orders_dimensions).toBeInstanceOf(DataResponse);
    expect(orders_dimensions.data).toBeDefined();
    expect(orders_dimensions.data.length).toBeGreaterThan(0);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {start: dateRange.start, end: dateRange.end},
      {
        page: 1000,
        per_page: 100,
      }
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
