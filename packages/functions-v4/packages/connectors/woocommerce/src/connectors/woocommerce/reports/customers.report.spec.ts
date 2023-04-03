import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceConnector} from '../woocommerce.connector';
import {WoocommerceCustomersReport, WoocommerceCustomersReportConfig} from './customers.report';
import * as fs from 'fs';
import path from 'path';
import {WoocommerceAPIClient} from '../../../api/woocommerce.api';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';

describe('WoocommerceCustomersReport', () => {
  const account = {id: '123456'} as unknown as WoocommerceAccount;

  let report: WoocommerceCustomersReport;
  let dateRange: DateRange;
  let config: WoocommerceCustomersReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new WoocommerceCustomersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'customers'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'customers.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockWoocommerceAPI {
      async customersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockWoocommerceAPI() as unknown as WoocommerceAPIClient;
    jest.spyOn(WoocommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'customersReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new WoocommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new WoocommerceCustomersReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'timezone'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('shuold get customers report', async () => {
    setupMockReport(() => new DataResponse(data));

    const customers = await report.report(account, dateRange, config);

    expect(customers.length).toBeGreaterThan(0);
    expect(customers.data[3].date).toEqual('2022-10-03T20:44:47');
    expect(customers.data[3].customer_id).toEqual(231);
    expect(customers.data[3].customer_full_name).toEqual('ABRAHAM SARRION MARTÍNEZ');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000, {page: 1000, per_page: 100});

    expect(res).toEqual(new DataResponse([], extras));
  });
});
