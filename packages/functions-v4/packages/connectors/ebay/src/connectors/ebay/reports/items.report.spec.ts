import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayItemsReport, EbayItemsReportConfig} from './items.report';
import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';

describe('EbayItemsReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;

  let report: EbayItemsReport;
  let dateRange: DateRange;
  let config: EbayItemsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new EbayItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'items'};
    data = [];
    // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockEbayAPIClientAPIClient extends EbayAPIClient {
      async itemsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockEbayAPIClientAPIClient(account) as unknown as EbayAPIClient;
    jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'itemsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new EbayConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new EbayItemsReport(),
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
