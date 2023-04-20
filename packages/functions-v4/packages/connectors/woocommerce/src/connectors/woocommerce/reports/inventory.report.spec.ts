import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceConnector} from '../woocommerce.connector';
import {WooCommerceInventoryReport, WooCommerceInventoryReportConfig} from './inventory.report';
import * as fs from 'fs';
import path from 'path';
import {WooCommerceAPIClient} from '../../../api/woocommerce.api';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';

describe('WooCommerceInventoryReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceInventoryReport;
  let dateRange: DateRange;
  let config: WooCommerceInventoryReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WooCommerceInventoryReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'inventory.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  it('should get the correct reportQueries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWooCommerceAPI {
      async inventoryReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWooCommerceAPI() as unknown as WooCommerceAPIClient;
    jest.spyOn(WooCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'inventoryReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WooCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WooCommerceInventoryReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date_created'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get inventory report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].type).toEqual('simple');

    expect(res.data[0].product_id).toEqual(4896);
    expect(res.data[0].product_name).toEqual(data[0].name);
    expect(res.data[0].product_status).toEqual(data[0].status);
    expect(res.data[0].image).toBe('https://realconservera.com/wp-content/uploads/2022/05/3394.png');
    expect(res.data[0].categories).toBe('Agujas, Novedades, Real Conservera');
    expect(res.data[0].categoriesIds).toBe('245, 255, 15');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({
      page: 1000,
      per_page: 100,
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
