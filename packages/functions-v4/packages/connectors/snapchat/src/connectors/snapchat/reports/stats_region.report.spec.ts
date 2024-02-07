import {SnapchatStatsRegionReport} from './stats_region.report';
import {SnapchatAccount} from '../../../snapchat.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {SnapchatReportDataConfig} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatStatsReport} from './stats.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {SnapchatConnector} from '../snapchat.connector';
import {setupMockStatsReport} from './_base.stats.report.spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('SnapchatStatsRegionReport', () => {
  const account = {
    id: '123456',
    adAccounts: [{id: '123456'}, {id: '7890'}, {id: '457', timezone: 'Europe/London'}],
  } as unknown as SnapchatAccount;

  let report: SnapchatStatsRegionReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;

  beforeEach(() => {
    report = new SnapchatStatsRegionReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'stats', ad_account: '457', fields: ['ad']};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/stats_region.json')));
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new SnapchatStatsReport(),
    () => setupMockStatsReport(() => data),
    undefined,
    {type: 'stats_region', ad_account: '123456'}
  );

  it('should contain modified region', async () => {
    report.type = 'stats_region';

    setupMockStatsReport(() => data);

    const res = await report.report(account, dateRange, config);
    const stat = res.data[0];

    expect(stat.region).toEqual('BLUE MOUNTAINS');
  });
});
