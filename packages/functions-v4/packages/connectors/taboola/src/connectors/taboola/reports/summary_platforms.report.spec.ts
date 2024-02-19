import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaSummaryPlatformsReport} from './summary_platforms.report';
import {TaboolaBaseReportDataConfig} from '../constants';
import {setupMockSummaryByBreakdownsReport} from './_base.taboola.summary.breakdown.report.spec';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('TaboolaSummaryPlatformsReport', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaSummaryPlatformsReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new TaboolaSummaryPlatformsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'summary_platforms', account_id: '123456'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/summary_platforms_report.json'));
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
    new TaboolaSummaryPlatformsReport(),
    () => setupMockSummaryByBreakdownsReport(() => new DataResponse(data)),
    undefined,
    {type: 'summary_platforms', account_id: '123456'}
  );

  it('should get an empty report', async () => {
    setupMockSummaryByBreakdownsReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
