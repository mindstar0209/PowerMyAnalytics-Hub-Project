import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CartStackAccount} from '../../../cartstack.account';
import {CartStackConnector} from '../cartstack.connector';
import {CartStackOrdersReport, CartStackOrdersReportConfig} from './orders.report';
import {CartStackAPIClient} from '../../../api/cartstack.api';
import {CartStackAuth} from '../../../auth/cartstack.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('CartStackOrdersReport', () => {
  let report: CartStackOrdersReport;
  const account: CartStackAccount = {id: '123456'} as unknown as CartStackAccount;
  let dateRange: DateRange;
  let config: CartStackOrdersReportConfig;
  let data: any;

  beforeEach(() => {
    report = new CartStackOrdersReport();
    dateRange = {start: new Date('2021-12-04'), end: new Date('2021-12-07')};
    config = {type: 'orders'};
    data = [
      {
        'Email Address': 'support@cartstack.com',
        'Recovery Date': '2019-12-18 10:36:19',
        'Order Amount': 592,
      },
      {
        'Email Address': 'support@cartstack.com',
        'Recovery Date': '2019-12-18 07:20:47',
        'Order Amount': 76.14,
      },
      {
        'Email Address': 'support@cartstack.com',
        'Recovery Date': '2019-12-18 07:14:38',
        'Order Amount': 86.24,
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([{site_id: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockCartStackAPIClient {
      async ordersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCartStackAPIClient() as unknown as CartStackAPIClient;
    jest.spyOn(CartStackAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'ordersReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CartStackConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new CartStackOrdersReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toEqual(2); //padding
  });

  it('should get a order report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toEqual(5);
    expect(res.data[0].email_address).toEqual(data[0]['Email Address']);
    expect(res.data[0].date).toEqual(data[0]['Recovery Date']);
    expect(res.data[0].order_amount).toEqual(data[0]['Order Amount']);
  });

  it('should create padding days ', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.find((datum: any) => datum.date === toShortISO(dateRange.start)).toBeTruthy);
    expect(res.data.find((datum: any) => datum.date === toShortISO(dateRange.end)).toBeTruthy);
  });
});
