import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {QuoraAccount} from '../../../quora.account';
import {QuoraConnector} from '../quora.connector';
import {QuoraDailyReport, QuoraDailyReportConfig} from './daily.report';
import {QuoraAPIClient} from '../../../api/quora.api';
import {QuoraAuth} from '../../../auth/quora.auth';

describe('QuoraDailyReport', () => {
  const account = {id: '123456'} as unknown as QuoraAccount;

  let report: QuoraDailyReport;
  let dateRange: DateRange;
  let config: QuoraDailyReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new QuoraDailyReport();
    dateRange = {start: new Date('2023-05-17'), end: new Date('2023-05-27')};
    config = {type: 'daily'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockQuoraAPI {
      async requestReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockQuoraAPI() as unknown as QuoraAPIClient;
    jest.spyOn(QuoraAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'requestReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new QuoraConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new QuoraDailyReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'date'
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get daily report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse(data));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
