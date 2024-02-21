import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleConnector} from '../shareasale.connector';
import {ShareASaleTransactionsReport, ShareASaleTransactionsReportConfig} from './transactions.report';
import {ShareASaleAPIClient} from '../../../api/shareasale.api';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';

describe('ShareASaleTransactionsReport', () => {
  const account = {id: '123456'} as unknown as ShareASaleAccount;

  let report: ShareASaleTransactionsReport;
  let dateRange: DateRange;
  let config: ShareASaleTransactionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new ShareASaleTransactionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'transactions'};
    data = [{dateoftrans: '2022-11-30 18:56:38.473', transdate: '11/30/2022 06:56:38 PM'}];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShareASaleAPI {
      async transactionsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShareASaleAPI() as unknown as ShareASaleAPIClient;
    jest.spyOn(ShareASaleAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'transactionsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShareASaleConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new ShareASaleTransactionsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get transactions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].dateoftrans).not.toBeDefined();
    expect(res.data[0].transdate).not.toBeDefined();
  });
});
