import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShipStationAccount} from '../../../shipstation.account';
import {ShipStationConnector} from '../shipstation.connector';
import {ShipStationOrdersReport, ShipStationOrdersReportConfig} from './orders.report';
import fs from 'fs';
import path from 'path';
import {setupMockReport} from './orders_and_line_items.report.spec';

describe('ShipStationOrdersReport', () => {
  const account = {id: '123456'} as unknown as ShipStationAccount;

  let report: ShipStationOrdersReport;
  let dateRange: DateRange;
  let config: ShipStationOrdersReportConfig;
  const data = JSON.parse(
    String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'ordersAndLineItemsReport.json')))
  );

  beforeEach(() => {
    report = new ShipStationOrdersReport();
    dateRange = {start: new Date('2022-03-27'), end: new Date('2022-04-27')};
    config = {type: 'orders', filter: 'orderDate'};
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
    new ShipStationConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new ShipStationOrdersReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(new DataResponse([]));
  });

  it('should orders report', async () => {
    const data = [
      {
        orderId: 785490724,
        orderNumber: '111-3719588-3011422',
        orderDate: '2023-01-09T07:31:07.0000000',
        shipTo: {
          name: 'Lissa swearengin',
        },
        items: [
          {
            quantity: 1,
          },
          {
            quantity: 1,
          },
        ],
        orderTotal: 74.95,
        amountPaid: 74.95,
        taxAmount: 0,
        shippingAmount: 0,
      },
    ];
    setupMockReport(() => new DataResponse(data));

    const orders = await report.report(account, dateRange, config.page);

    expect(orders).toBeDefined();
    expect(orders.data[0]).toHaveProperty('shippingAmount');
    expect(orders.data[0]).toHaveProperty('orderId');
    expect(orders.data[0]).not.toHaveProperty('shipTo');
    expect(orders.data[0].total_quantity).toEqual(2);
    expect(orders.data[0]).not.toHaveProperty('items');
  });
});
