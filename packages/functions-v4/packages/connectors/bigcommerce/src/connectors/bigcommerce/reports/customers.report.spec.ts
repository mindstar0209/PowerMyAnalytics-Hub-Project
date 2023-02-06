import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAPIClient} from '../../../api/bigcommerce.api';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {BigCommerceConnector} from '../bigcommerce.connector';
import {BigCommerceCustomersReport, BigCommerceCustomersReportConfig} from './customers.report';

describe('BigCommerceCustomersReport', () => {
  const account = {
    id: '793jdx792l',
    token: {
      access_token: 'x13wi1fn1xvumtz64d52gn7snzupw2',
    },
  } as unknown as BigCommerceAccount;

  let report: BigCommerceCustomersReport;
  let dateRange: DateRange;
  let config: BigCommerceCustomersReportConfig;
  // const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'customers.json'))));

  let data: any[];

  beforeEach(() => {
    report = new BigCommerceCustomersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2023-02-05')};
    config = {type: 'customers'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: account.id}]);
  });

  // it('should create customers report', async () => {
  //   const report = await report.report(account, dateRange, config);
  //
  //   expect(report).toBeDefined();
  // });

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
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
