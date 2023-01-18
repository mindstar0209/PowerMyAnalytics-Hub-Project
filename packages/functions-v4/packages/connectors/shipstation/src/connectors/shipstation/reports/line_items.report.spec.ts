import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {ShipStationLineItemsReport} from './line_items.report';
import {ShipStationOrdersReport} from './orders.report';
import {ShipStationOrdersLineItemsReportConfig} from './orders_line_items.report';
import fs from 'fs';
import path from 'path';
import {ShipStationAPIClient} from '../../../api/shipstation.api';
import {ShipStationAuth} from '../../../auth/shipstation.auth';

describe('ShipStationLineItemsReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;
  let report: ShipStationOrdersReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersLineItemsReportConfig;
  let reportSpy: jest.SpyInstance;
  const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersLineItemsReport.json'))));

  beforeEach(() => {
    report = new ShipStationLineItemsReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'line_items', filter: 'orderDate'};
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'orderDate'},
      {
        account_id: '123456',
        filter: 'modifyDate',
      },
    ]);
  });

  it('should always get empty report queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShipStationAPIClient {
      async ordersAndLineItemsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShipStationAPIClient() as unknown as ShipStationAPIClient;
    jest.spyOn(ShipStationAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'ordersAndLineItemsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShipStationConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new ShipStationLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should line items report', async () => {
    setupMockReport(() => new DataResponse(data));

    const lineItems = await report.report(account, dateRange, config.page);

    expect(lineItems).toBeDefined();
    expect(lineItems.data[0]).toHaveProperty('orderItemId');
    expect(lineItems.data[0]).toHaveProperty('sku');
    expect(lineItems.data[0]).not.toHaveProperty('billTo');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(dateRange, {filter: 'orderDate', page: 1000, type: 'line_items'});

    expect(res).toEqual(new DataResponse([], extras));
  });
});
