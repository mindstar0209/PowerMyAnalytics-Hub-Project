import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceConnector} from '../woocommerce.connector';
import {WoocommerceInventoryReport, WoocommerceInventoryReportConfig} from './inventory.report';
import * as fs from 'fs';
import path from 'path';
import {WoocommerceAPIClient} from '../../../api/woocommerce.api';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';

describe('WoocommerceInventoryReport', () => {
  const account = {id: '123456'} as unknown as WoocommerceAccount;

  let report: WoocommerceInventoryReport;
  let dateRange: DateRange;
  let config: WoocommerceInventoryReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WoocommerceInventoryReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'inventory.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWoocommerceAPI {
      async inventoryReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWoocommerceAPI() as unknown as WoocommerceAPIClient;
    jest.spyOn(WoocommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'inventoryReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WoocommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WoocommerceInventoryReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get inventory report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data[0].product_id).toEqual(4896);
    expect(res.data[0].product_name).toEqual('Agujas en Aceite de Oliva');
    expect(res.data[0].product_status).toEqual('publish');
    expect(res.data[0].image).toBe('https://realconservera.com/wp-content/uploads/2022/05/3394.png');
    expect(res.data[0].categories).toBe('Agujas, Novedades, Real Conservera');
    expect(res.data[0].categoriesIds).toBe('245, 255, 15');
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
