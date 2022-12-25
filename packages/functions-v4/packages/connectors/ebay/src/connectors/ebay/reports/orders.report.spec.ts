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

describe('EbayOrdersReport', () => {
  let report: EbayOrdersReport;
  let dateRange: DateRange;
  let config: EbayOrdersReportConfig;
  let data: any[];
  const account = {id: '123456'} as unknown as EbayAccount;

  beforeEach(() => {
    report = new EbayOrdersReport();
    dateRange = {start: new Date(Date.now() - 89 * dayTime), end: new Date(Date.now())};
    config = {type: 'orders'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([]);
  });

  let reportSpy: jest.SpyInstance;
  function setupMockReport(func: CallableFunction) {
    class MockEbayAPIClient {
      async ordersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockEbayAPIClient() as unknown as EbayAPIClient;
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
