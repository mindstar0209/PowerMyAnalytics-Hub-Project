import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayOrdersReport, EbayOrdersReportConfig} from './orders.report';
import {dayTime} from '@pma/shared/utils/date/date';
import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';
import fs from 'fs';
import path from 'path';

describe('EbayOrdersReport', () => {
  let report: EbayOrdersReport;
  let dateRange: DateRange;
  let config: EbayOrdersReportConfig;
  let data: any[];
  const account = {id: '123456'} as unknown as EbayAccount;

  beforeEach(() => {
    report = new EbayOrdersReport();
    dateRange = {start: new Date(Date.now() - 89 * dayTime), end: new Date(Date.now())};
    config = {type: 'orders', page: 0};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'orders.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([{ebayId: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;
  function setupMockReport(func: CallableFunction) {
    class MockEbayAPIClient extends EbayAPIClient {
      async ordersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockEbayAPIClient(account) as unknown as EbayAPIClient;
    jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'ordersReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new EbayConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new EbayOrdersReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'creationDate'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config.page);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should not pass fields in deleteFields property', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).not.toHaveProperty('pricingSummary');
    expect(res.data[0]).not.toHaveProperty('paymentSummary');
    expect(res.data[0]).not.toHaveProperty('fulfillmentHrefs');
  });

  it('should include all "fixed" fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config.page);

    expect(res.length).toEqual(201);
    expect(res.data[0]['date']).toEqual('2022-12-27');
    expect(res.data[0]['cancelStatus']).toBeDefined();
    expect(res.data[0]['line_item_id']).toEqual('10051199797811');
    expect(res.data[0]['legacy_item_id']).toEqual('266017789501');
    expect(res.data[0]['item_name']).toEqual(
      'Dell Inspiron 15 3525 Ryzen 5 5825U 16GB 512GB SSD 1920 x 1080 TOUCH A Grade'
    );
    expect(res.data[0]['sku']).toEqual('1658498 A Grade');
    expect(res.data[0]['quantity']).toEqual(1);
    expect(res.data[0]['total']).toBeInstanceOf(Object);
    expect(res.data[0]['tax']).toEqual(30.48);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({end: dateRange.end, start: dateRange.start}, 1000);
    expect(res).toEqual(new DataResponse([], extras));
  });
});
