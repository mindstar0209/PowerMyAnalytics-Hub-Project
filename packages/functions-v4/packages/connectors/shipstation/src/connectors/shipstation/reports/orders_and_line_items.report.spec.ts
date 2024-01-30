import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {
  ShipStationOrdersAndLineItemsReport,
  ShipStationOrdersAndLineItemsReportConfig,
} from './orders_and_line_items.report';
import {ShipStationAuth} from '../../../auth/shipstation.auth';
import {ShipStationAPIClient} from '../../../api/shipstation.api';
import fs from 'fs';
import path from 'path';

export function setupMockReport(func: CallableFunction) {
  class MockShipStationAPI {
    async ordersReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockShipStationAPI() as unknown as ShipStationAPIClient;
  jest.spyOn(ShipStationAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'ordersReport');
}

describe('ShipStationOrdersAndLineItemsReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;

  let report: ShipStationOrdersAndLineItemsReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersAndLineItemsReportConfig;
  const data = JSON.parse(
    String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersAndLineItemsReport.json')))
  );

  beforeEach(() => {
    report = new ShipStationOrdersAndLineItemsReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_line_items', filter: 'orderDate'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'orderDate'},
      {account_id: '123456', filter: 'modifyDate'},
    ]);
  });

  it('should always get empty report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([]);
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShipStationConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new ShipStationOrdersAndLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({orders: [], orders_dimensions: [], line_items: []}));
  });

  it('should get orders and line items report', async () => {
    setupMockReport(() => new DataResponse(data));

    const ordersAndLineItemsReport = await report.report(account, dateRange, config.page);

    expect(ordersAndLineItemsReport.data.orders.length).toBeGreaterThan(0);
    expect(ordersAndLineItemsReport.data.orders_dimensions.length).toBeGreaterThan(0);
    expect(ordersAndLineItemsReport.data.line_items.length).toBeGreaterThan(0);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(dateRange, {
      filter: 'orderDate',
      page: 1000,
      type: 'orders_line_items',
    });

    expect(res).toEqual(new DataResponse({orders: [], orders_dimensions: [], line_items: []}, extras));
  });
});
