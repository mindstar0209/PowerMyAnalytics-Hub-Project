import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatConnector} from '../snapchat.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {SnapchatReportDataConfig} from '../constants';
import path from 'path';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import {SnapchatBaseStatsReport} from './_base.stats.report';

class MockBaseStatsReport extends SnapchatBaseStatsReport {
  type = 'mock';
  breakdownDimension = 'mock';
}

export function setupMockStatsReport(func: CallableFunction) {
  class MockSnapchatAPI {
    async stats(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
  jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'stats');
}

describe('SnapchatBaseStatsReport', () => {
  const account = {adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: MockBaseStatsReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;

  beforeEach(() => {
    report = new MockBaseStatsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'mock', ad_account: '123456'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/stats_country.json')));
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
    new MockBaseStatsReport(),
    () => setupMockStatsReport(() => data),
    undefined,
    {type: 'mock', ad_account: '123456'}
  );

  it('should always get empty queries', () => {
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', () => {
    const queries = report.reportQueries(account);

    expect(queries).toEqual([
      {
        ad_account: '123456',
        attribution_windows: '',
        conversion_type: '',
      },
      {
        ad_account: '7890',
        attribution_windows: '',
        conversion_type: '',
      },
    ]);
  });

  it('empty account should get empty queries', () => {
    const request = report.reportQueries({} as any);

    expect(request).toEqual([]);
  });

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, ad_account: 'meowmewo'};

    setupMockStatsReport(() => new DataResponse({}));

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should return expected data', async () => {
    const reportSpyOn = setupMockStatsReport(() => data);

    const res = await report.report(account, dateRange, config);
    const stat = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(reportSpyOn).toHaveBeenCalledWith('123456', {
      action_report_time: 'conversion',
      breakdown: 'campaign',
      conversion_source_types: 'total,web,app,offline',
      end_time: '2022-04-27T00:00:00Z',
      fields: '',
      granularity: 'TOTAL',
      report_dimension: 'mock',
      start_time: '2021-04-27T00:00:00Z',
    });
    expect(stat.date).toEqual('2023-08-03');
    expect(stat.campaign_id).toEqual('456');
    expect(stat.spend).toEqual(190.13602);
    expect(stat.conversion_purchases_value).toEqual(22.312318);
  });
});
