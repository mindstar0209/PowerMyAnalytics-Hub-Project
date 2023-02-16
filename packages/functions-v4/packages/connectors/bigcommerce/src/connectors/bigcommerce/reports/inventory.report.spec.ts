import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceConnector} from '../bigcommerce.connector';
import {BigCommerceInventoryReport, BigCommerceInventoryReportConfig} from './inventory.report';
import {BigCommerceAPIClient} from '../../../api/bigcommerce.api';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import fs from 'fs';
import path from 'path';

describe('BigCommerceInventoryReport', () => {
  const account = {id: '123456'} as unknown as BigCommerceAccount;

  let report: BigCommerceInventoryReport;
  let dateRange: DateRange;
  let config: BigCommerceInventoryReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new BigCommerceInventoryReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'inventory.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{store_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockBigCommerceAPI {
      async inventoryReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockBigCommerceAPI() as unknown as BigCommerceAPIClient;
    jest.spyOn(BigCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'inventoryReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new BigCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new BigCommerceInventoryReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get inventory report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].product_id).toEqual(112);
    expect(res.data[0].stock_quantity).toEqual(0);
  });

  // TODO: remove ?
  it('should handle empty string date_created field', async () => {
    data[0]['date_modified'] = '';
    setupMockReport(() => new DataResponse(data));

    const inventory = await report.report(account, dateRange, config);

    expect(inventory.data[0]['date_modified']).toBe('');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {
        page: 1000,
        type: 'inventory',
      }
    );

    expect(res).toEqual(new DataResponse([], [new PaginationComplexResponse(2000)]));
  });
});
