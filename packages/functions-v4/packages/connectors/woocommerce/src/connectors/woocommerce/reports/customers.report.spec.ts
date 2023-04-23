import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceConnector} from '../woocommerce.connector';
import {WooCommerceCustomersReport, WooCommerceCustomersReportConfig} from './customers.report';
import * as fs from 'fs';
import path from 'path';
import {WooCommerceAPIClient} from '../../../api/woocommerce.api';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';

describe('WooCommerceCustomersReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceCustomersReport;
  let dateRange: DateRange;
  let config: WooCommerceCustomersReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WooCommerceCustomersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'customers'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'customers.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  it('should get the correct reportQueries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWooCommerceAPI {
      async customersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWooCommerceAPI() as unknown as WooCommerceAPIClient;
    jest.spyOn(WooCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'customersReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WooCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WooCommerceCustomersReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date_created'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get customers report', async () => {
    setupMockReport(() => new DataResponse(data));

    const customers = await report.report(account, dateRange, config);

    expect(customers.data[3].username).toEqual('abraham.sarrion martinez');

    expect(customers.data[3].date).toEqual(data[3].date_created);
    expect(customers.data[3].customer_id).toEqual(data[3].id);
    expect(customers.data[3].customer_full_name).toEqual(`${data[3].first_name} ${data[3].last_name}`);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({
      page: 1000,
      per_page: 100,
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
