import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleConnector} from '../shareasale.connector';
import {ShareASaleBalanceReport} from './balance.report';
import {ShareASaleAPIClient} from '../../../api/shareasale.api';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';

describe('ShareASaleBalanceReport', () => {
  const account = {id: '123456'} as unknown as ShareASaleAccount;

  let report: ShareASaleBalanceReport;
  let data: any[];

  beforeEach(() => {
    report = new ShareASaleBalanceReport();
    data = [{Balance: 5}];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShareASaleAPI {
      async balanceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShareASaleAPI() as unknown as ShareASaleAPIClient;
    jest.spyOn(ShareASaleAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'balanceReport');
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
    new ShareASaleBalanceReport(),
    () => setupMockReport(() => new DataResponse(data))
  );
});
