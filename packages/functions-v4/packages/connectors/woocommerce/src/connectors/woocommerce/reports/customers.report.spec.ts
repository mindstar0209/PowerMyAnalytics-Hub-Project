import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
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
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('shuold get customers report', async () => {
    setupMockReport(() => new DataResponse(data));

    const customers = await report.report(account, dateRange, config);

    console.log('customers', customers);

    // expect(customers.length).toBeGreaterThan(0);
    // for (const customer of customers) {
    //   if((customer.first_name !== '') && (customer.last_name !== '')) {
    //     expect(customer.customer_full_name).toEqual(`${customer.first_name} ${customer.last_name}`);
    //   }
    // }
    // for(const customer of customers) {
    //   expect(customer.date).toEqual(customer.date_created);
    //   expect(customer.customer_id).toBeDefined();
    // }
  });

  // fit('should pass extras', async () => {
  //   const extras = [new PaginationComplexResponse(2000)];
  //
  //   const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
  //
  //   const res = await report.report(account, dateRange, {...config, page: 1000});
  //
  //   expect(reportSpyOn).toHaveBeenCalledWith(1000);
  //
  //   expect(res).toEqual(new DataResponse([], extras));
  // });
});
