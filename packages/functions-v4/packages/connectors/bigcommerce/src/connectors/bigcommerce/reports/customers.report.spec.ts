import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAPIClient} from '../../../api/bigcommerce.api';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {BigCommerceConnector} from '../bigcommerce.connector';
import {BigCommerceCustomersReport, BigCommerceCustomersReportConfig} from './customers.report';
import fs from 'fs';
import path from 'path';

describe('BigCommerceCustomersReport', () => {
  const account = {
    id: '793jdx792l',
    token: {
      access_token: 'x13wi1fn1xvumtz64d52gn7snzupw2',
    },
  } as unknown as BigCommerceAccount;

  let report: BigCommerceCustomersReport;
  let customersReport: any;
  let dateRange: DateRange;
  let config: BigCommerceCustomersReportConfig;
  const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'customers.json'))));

  beforeEach(() => {
    report = new BigCommerceCustomersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2023-02-05')};
    config = {type: 'customers'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{store_id: account.id}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockBigCommerceAPI {
      async customersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockBigCommerceAPI() as unknown as BigCommerceAPIClient;
    jest.spyOn(BigCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'customersReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new BigCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new BigCommerceCustomersReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date_created'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    customersReport = await report.report(account, dateRange, config);

    expect(customersReport).toEqual(new DataResponse([]));
  });

  it('should get customers report', async () => {
    setupMockReport(() => new DataResponse(data));

    customersReport = await report.report(account, dateRange, config);

    expect(customersReport.data.length).toBeGreaterThan(0);
    expect(customersReport.data[0]['date']).toEqual(customersReport.data[0]['date_created']);
    expect(customersReport.data[0]['customer_id']).toEqual(data[0]['id']);
    expect(customersReport.data[0]['customer_full_name']).toEqual(
      `${customersReport.data[0]['first_name']} ${customersReport.data[0]['last_name']}`
    );
  });

  it('should handle empty string date_created field', async () => {
    data[0]['date_created'] = '';
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0]['date_created']).toBe('');
  });

  it('should pass extras with created filter', async () => {
    config.filter = 'created';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    customersReport = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {page: 1000, type: 'customers', filter: 'created'}
    );

    expect(customersReport).toEqual(new DataResponse([], []));
  });

  it('should pass extras with modified filter', async () => {
    config.filter = 'modified';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    customersReport = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {page: 1000, type: 'customers', filter: 'modified'}
    );

    expect(customersReport).toEqual(new DataResponse([], []));
  });
});
