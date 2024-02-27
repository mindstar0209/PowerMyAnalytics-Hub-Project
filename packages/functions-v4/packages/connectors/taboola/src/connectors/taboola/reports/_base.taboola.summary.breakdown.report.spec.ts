import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaConnector} from '../taboola.connector';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {TaboolaBaseSummaryBreakdownReport} from './_base.taboola.summary.breakdown.report';
import {TaboolaBaseReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

class MockTaboolaBaseReport extends TaboolaBaseSummaryBreakdownReport {
  type = 'mock';
  taboolaType = 'mock';
}

export function setupMockSummaryByBreakdownsReport(func: CallableFunction) {
  class MockSnapchatAPI {
    async summaryByBreakdowns(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
  jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
}

describe('Base Report', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaBaseSummaryBreakdownReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new MockTaboolaBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'mock', account_id: '7890'};
    data = dataFromFile(path.resolve(__dirname, './test-assets/base_summary_report.json'));
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new MockTaboolaBaseReport(),
    () => setupMockSummaryByBreakdownsReport(() => new DataResponse(data)),
    undefined,
    {type: 'mock', account_id: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, account_id: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('empty account should get empty queries', () => {
    const request = report.queries(account);

    expect(request).toEqual([]);
  });

  it('should get the correct reportQueries', () => {
    const queries = report.reportQueries(account);

    expect(queries).toEqual([{account_id: '123456'}, {account_id: '7890'}]);
  });

  it('should get an empty report', async () => {
    setupMockSummaryByBreakdownsReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get the correct data', async () => {
    setupMockSummaryByBreakdownsReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(entity.date).toEqual('2023-04-20');
    expect(entity.conversions).toEqual(42);

    expect(entity.conversions_from_clicks).toEqual('101');
    expect(entity.conversions_from_views).toEqual(3);

    expect(entity.cpa_actions_num).not.toBeDefined();
    expect(entity.cpa_actions_num_from_clicks).not.toBeDefined();
    expect(entity.cpa_actions_num_from_views).not.toBeDefined();
  });
});
