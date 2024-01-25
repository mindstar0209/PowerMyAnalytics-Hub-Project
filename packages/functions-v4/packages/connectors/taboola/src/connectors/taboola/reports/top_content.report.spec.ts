import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaTopContentReport} from './top_content.report';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {TaboolaBaseReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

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
    data = dataFromFile(path.resolve(__dirname, 'test-assets/top_content_report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async topContent(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
    jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'topContent');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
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

  it('should always get empty queries', () => {
    const request = report.queries(account);

    expect(request).toEqual([]);
  });

  it('should get the correct reportQueries', () => {
    const queries = report.reportQueries(account);

    expect(queries).toEqual([{account_id: '123456'}, {account_id: '7890'}]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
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

  it('should delete fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(entity).not.toHaveProperty('item');
    expect(entity).not.toHaveProperty('campaign');
    expect(entity).not.toHaveProperty('actions');
    expect(entity).not.toHaveProperty('actions_num_from_clicks');
    expect(entity).not.toHaveProperty('actions_num_from_views');
    expect(entity).not.toHaveProperty('cvr');
    expect(entity).not.toHaveProperty('cvr_clicks');
    expect(entity).not.toHaveProperty('cvr_views');
  });

  it('should contain added additional fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(entity).toHaveProperty('date');
    expect(entity).toHaveProperty('item_id');
    expect(entity).toHaveProperty('campaign_id');
    expect(entity).toHaveProperty('conversions');
    expect(entity).toHaveProperty('conversions_from_clicks');
    expect(entity).toHaveProperty('conversions_from_views');
  });
});
