import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {ShipStationOrdersDimensionsReport, ShipStationOrdersDimensionsReportConfig} from './orders_dimensions.report';
import fs from 'fs';
import path from 'path';
import {ShipStationAPIClient} from '../../../api/shipstation.api';
import {ShipStationAuth} from '../../../auth/shipstation.auth';

describe('ShipStationOrdersDimensionsReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;

  let report: ShipStationOrdersDimensionsReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersDimensionsReportConfig;
  let reportSpy: jest.SpyInstance;
  const data = JSON.parse(
    String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersAndLineItemsReport.json')))
  );

  beforeEach(() => {
    report = new ShipStationOrdersDimensionsReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_dimensions', filter: 'orderDate'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShipStationAPIClient {
      async getReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShipStationAPIClient() as unknown as ShipStationAPIClient;
    jest.spyOn(ShipStationAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShipStationConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new ShipStationOrdersDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('orders', dateRange, {
      filter: 'orderDate',
      page: 1000,
      type: 'orders_dimensions',
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
