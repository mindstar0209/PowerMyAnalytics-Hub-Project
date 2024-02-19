import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {ShipStationLineItemsReport} from './line_items.report';
import {ShipStationOrdersReport} from './orders.report';
import {ShipStationOrdersAndLineItemsReportConfig} from './orders_and_line_items.report';
import fs from 'fs';
import path from 'path';
import {setupMockReport} from './orders_and_line_items.report.spec';

describe('ShipStationLineItemsReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;
  let report: ShipStationOrdersReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersAndLineItemsReportConfig;
  const data = JSON.parse(
    String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersAndLineItemsReport.json')))
  );

  beforeEach(() => {
    report = new ShipStationLineItemsReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'line_items', filter: 'orderDate'};
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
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
    new ShipStationLineItemsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get line items report', async () => {
    setupMockReport(() => new DataResponse(data));

    const lineItems = await report.report(account, dateRange, config.page);

    expect(lineItems).toBeDefined();
    expect(lineItems.data[0].orderId).toEqual(785490724);
    expect(lineItems.data[0].line_item_tax).toBeDefined();
    expect(lineItems.data[0].line_item_shipping).toBeDefined();
  });
});
