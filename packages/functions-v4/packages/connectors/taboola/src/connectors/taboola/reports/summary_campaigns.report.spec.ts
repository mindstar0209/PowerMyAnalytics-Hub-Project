import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaSummaryCampaignsReport} from './summary_campaigns.report';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {TaboolaBaseReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('TaboolaSummaryCampaignsReport', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaSummaryCampaignsReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TaboolaSummaryCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'summary_campaigns', account_id: '123456'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/campaign_summary_report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async summaryByCampaign(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
    jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'summaryByCampaign');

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
    new TaboolaSummaryCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'summary_campaigns', account_id: '123456'}
  );

  it('should get the correct queries', () => {
    const queries = report.queries(account as any);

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
    expect(entity.campaign_id).toEqual('7172377');
    expect(entity.conversions).toEqual(45);
    expect(entity.conversions_from_clicks).toEqual(46);
    expect(entity.conversions_from_views).toEqual(47);
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: any) => {
      expect(row).not.toHaveProperty('campaign');
      expect(row).not.toHaveProperty('campaigns_num');
      expect(row).not.toHaveProperty('cpa_actions_num');
      expect(row).not.toHaveProperty('cpa_actions_num_from_clicks');
      expect(row).not.toHaveProperty('cpa_actions_num_from_views');
    });
  });
});
