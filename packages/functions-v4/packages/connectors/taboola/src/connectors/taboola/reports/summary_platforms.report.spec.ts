import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaSummaryPlatformsReport} from './summary_platforms.report';
import {TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import fs from 'fs';
import path from 'path';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';

describe('TaboolaSummaryPlatformsReport', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaSummaryPlatformsReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TaboolaSummaryPlatformsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'summary_platforms', account_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/summary_platforms_Report.json'))));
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
    new TaboolaSummaryPlatformsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'summary_platforms', account_id: '123456'}
  );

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
    expect(entity.campaign_id).toEqual('332');
    expect(entity.conversions).toEqual(15);
    expect(entity.conversions_from_clicks).toEqual(14);
    expect(entity.conversions_from_views).toEqual(1);
  });
});
