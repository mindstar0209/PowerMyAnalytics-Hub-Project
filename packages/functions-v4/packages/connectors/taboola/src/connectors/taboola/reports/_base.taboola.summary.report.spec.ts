import {TaboolaBaseSummaryReport, TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import fs from 'fs';
import path from 'path';
import {TaboolaConnector} from '../taboola.connector';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

class MockTaboolaBaseReport extends TaboolaBaseSummaryReport {
  type = 'mock';
  taboolaType = 'mock';
}

describe('Base Report', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaBaseSummaryReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockTaboolaBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'summary_campaigns', account_id: '7890'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/base_summary_Report.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async summaryByBreakdowns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
    jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'summaryByBreakdowns');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockTaboolaBaseReport(),
    () => setupMockReport(() => new DataResponse(data)),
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
    const request = report.queries({
      id: '123456',
      token: 'mewomewomew',
      accounts: {},
    } as any);

    expect(request).toEqual([]);
  });

  it('should get the correct data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(entity.conversions).toEqual('42');
    expect(entity.cpa_actions_num_from_clicks).toEqual('101');
    expect(entity.cpa_actions_num_from_views).toEqual(3);
    expect(entity.date).toEqual('2023-04-20');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    report.taboolaType = 'summary_audience';

    const res = await report.report(account, dateRange, config);

    expect(res.data).not.toHaveProperty('cpa_actions_num');
  });

  it('should delete fields', () => {
    const res = report.buildData(new DataResponse(data));

    res.data.forEach((row: any) => {
      expect(row).not.toHaveProperty('cpa_actions_num_from_clicks');
      expect(row).not.toHaveProperty('cpa_actions_num_from_views');
    });
  });

  it('should contain added additional fields', () => {
    const res = report.buildData(new DataResponse(data));

    res.data.forEach((row: any) => {
      expect(row).toHaveProperty('conversions_from_clicks');
      expect(row).toHaveProperty('conversions_from_views');
    });
  });
});
