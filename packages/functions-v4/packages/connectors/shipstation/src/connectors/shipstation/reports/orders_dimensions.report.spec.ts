import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {ShipStationOrdersDimensionsReport, ShipStationOrdersDimensionsReportConfig} from './orders_dimensions.report';
import fs from 'fs';
import path from 'path';
import {setupMockReport} from './orders_and_line_items.report.spec';

describe('ShipStationOrdersDimensionsReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;

  let report: ShipStationOrdersDimensionsReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersDimensionsReportConfig;
  const data = JSON.parse(
    String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersAndLineItemsReport.json')))
  );

  beforeEach(() => {
    report = new ShipStationOrdersDimensionsReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_dimensions', filter: 'orderDate'};
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{account_id: '123456'}]);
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
    new ShipStationOrdersDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const ordersDimensions = await report.report(account, dateRange, config);

    expect(ordersDimensions).toEqual(new DataResponse([]));
  });

  it('should have right properties', async () => {
    setupMockReport(() => new DataResponse(data));

    const ordersDimensions = await report.report(account, dateRange, config);

    expect(ordersDimensions).toBeDefined();
    expect(ordersDimensions.data[0].orderId).toEqual(785490724);
    expect(ordersDimensions.data[0].recipient).toEqual('Lissa swearengin');
    expect(ordersDimensions.data[0]).toHaveProperty('storeName');
  });
});
