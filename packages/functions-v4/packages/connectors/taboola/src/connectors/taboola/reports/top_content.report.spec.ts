import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaTopContentReport} from './top_content.report';
import {TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import fs from 'fs';
import path from 'path';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

describe('TaboolaTopContentReport', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaTopContentReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TaboolaTopContentReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'top_content', account_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/top_content_Report.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async requestTopContent(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
    jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'requestTopContent');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TaboolaTopContentReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'summary_campaigns', account_id: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, account_id: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res.data).toEqual([]);
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(entity.date).toEqual('2021-04-27');
    expect(entity.item_id).toEqual('3021619628');
    expect(entity.campaign_id).toEqual('7172377');
    expect(entity.conversions).toEqual(5);
    expect(entity.conversions_from_clicks).toEqual(5);
    expect(entity.conversions_from_views).toEqual(1);
  });
});
