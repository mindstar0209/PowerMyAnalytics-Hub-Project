import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatStatsReport} from './stats.report';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {SnapchatConnector} from '../snapchat.connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('SnapchatStatsReport', () => {
  const account = {
    id: '123456',
    adAccounts: [{id: '123456'}, {id: '7890'}, {id: '457', timezone: 'Europe/London'}],
  } as unknown as SnapchatAccount;

  let report: SnapchatStatsReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new SnapchatStatsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'stats',
      ad_account: '457',
      attribution_windows: '',
      conversion_type: '',
    };
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/stats.json')));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async stats(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
    jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'stats');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new SnapchatStatsReport(),
    () => setupMockReport(() => data),
    undefined,
    {type: 'stats', ad_account: '123456', fields: ['campaign']}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, ad_account: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get the correct queries', () => {
    const queries = report.queries(account);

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
      {
        ad_account: '457',
        attribution_windows: '',
        conversion_type: '',
      },
    ]);
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should return expected data when granularity = TOTAL', async () => {
    const reportSpyOn = setupMockReport(() => data);

    const modifiedConfig = {...config, fields: ['ad'], attribution_windows: 'meow,test'};

    const res = await report.report(account, dateRange, modifiedConfig);
    const stats = res.data[0];

    expect(reportSpyOn).toHaveBeenCalledWith('457', {
      action_report_time: 'conversion',
      breakdown: 'campaign',
      conversion_source_types: 'total,web,app,offline',
      end_time: '2022-04-27T00:00:00+01:00',
      fields: '',
      granularity: 'TOTAL',
      start_time: '2021-04-27T00:00:00+01:00',
      swipe_up_attribution_window: 'meow',
      view_attribution_window: 'test',
    });
    expect(res.data.length).toBeGreaterThan(0);
    expect(stats.spend).toEqual(0.03);
    expect(stats.conversion_purchases_value).toEqual(22.312312);
    expect(stats.campaign_id).toEqual('456');
    expect(stats.date).toEqual('2023-08-18');
  });

  it('should return expected data when granularity = DAY', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, {...config, fields: ['campaign']});
    const stats = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(stats.campaign_id).toEqual('456');
    expect(stats.spend).toEqual(0.03);
    expect(stats.conversion_purchases_value).toEqual(22.312312);
    expect(stats.date).toEqual('2023-08-18');
  });
});
