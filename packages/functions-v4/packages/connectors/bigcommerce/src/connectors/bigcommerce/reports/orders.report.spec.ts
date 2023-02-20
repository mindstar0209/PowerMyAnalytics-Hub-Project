import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceConnector} from '../bigcommerce.connector';
import {BigCommerceOrdersReport, BigCommerceOrdersReportConfig} from './orders.report';
import fs from 'fs';
import path from 'path';
import {BigCommerceAPIClient} from '../../../api/bigcommerce.api';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';

describe('BigCommerceOrdersReport', () => {
  const account = {id: '123456'} as unknown as BigCommerceAccount;

  let report: BigCommerceOrdersReport;
  let dateRange: DateRange;
  const config = {page: 1, filter: 'created'} as unknown as BigCommerceOrdersReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new BigCommerceOrdersReport();
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {store_id: '123456', filter: 'created'},
      {store_id: '123456', filter: 'modified'},
    ]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{store_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockBigCommerceAPI {
      async ordersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockBigCommerceAPI() as unknown as BigCommerceAPIClient;
    jest.spyOn(BigCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'ordersReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new BigCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new BigCommerceOrdersReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get orders report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.at(0).order_id).toEqual(100);
    expect(res.data.at(0).country).toEqual('United States');
    expect(res.data.at(0).country_iso2).toEqual('US');
    expect(res.data.at(-1).country).toEqual('');
    expect(res.data.at(-1).country_iso2).toEqual('');
  });

  it('should check date created earlier than date modified and check date equal to date created', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.at(0).date_modified > res.data.at(0).date_created).toBeTruthy();

    expect(res.data.at(0).date).toEqual(data.at(0).date_created);
  });

  it('should check if address fields are correct', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.at(0).country).toEqual(data[0].billing_address.country);
    expect(res.data.at(0).country_iso2).toEqual(data[0].billing_address.country_iso2);
  });

  it('should handle empty string date_created field', async () => {
    data[0].date_created = '';
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);

    expect(req.data[0].date_created).toBe('');
  });

  it('should pass extras with created filter', async () => {
    config.filter = 'created';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {filter: config.filter, page: 1000}
    );

    expect(res).toEqual(new DataResponse([], [new PaginationComplexResponse(2000)]));
  });

  it('should pass extras with modified filter', async () => {
    config.filter = 'modified';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {filter: config.filter, page: 1000}
    );

    expect(res).toEqual(new DataResponse([], [new PaginationComplexResponse(2000)]));
  });
});
