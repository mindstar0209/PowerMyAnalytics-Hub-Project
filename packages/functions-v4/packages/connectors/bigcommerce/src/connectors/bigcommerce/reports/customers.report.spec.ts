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
  const account = {id: '123456'} as unknown as BigCommerceAccount;

  let report: BigCommerceCustomersReport;
  let dateRange: DateRange;
  let config: BigCommerceCustomersReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new BigCommerceCustomersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2023-02-05')};
    config = {type: 'customers'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'customers.json'))));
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
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get customers report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toBeGreaterThan(0);
    expect(res.data.at(0)['date']).toEqual('2020-10-17T17:39:19Z');
    expect(res.data.at(0)['customer_id']).toEqual(data[0]['id']);
    expect(res.data.at(0)['customer_full_name']).toEqual('Don McCann');
  });

  // TODO: remove ?
  it('should handle empty string date_created field', async () => {
    data.at(0)['date_created'] = '';
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);

    expect(req.data.at(0)['date_created']).toBe('');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {page: 1000, type: 'customers'}
    );

    expect(res).toEqual(new DataResponse([], []));
  });
});
