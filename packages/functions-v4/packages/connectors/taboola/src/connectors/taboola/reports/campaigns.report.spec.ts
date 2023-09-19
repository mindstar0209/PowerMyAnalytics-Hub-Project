import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaCampaignsReport} from './campaigns.report';
import {TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import fs from 'fs';
import path from 'path';
import {TaboolaAPIClient} from '../../../api/taboola.api';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

describe('TaboolaCampaignsReport', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  let report: TaboolaCampaignsReport;
  let dateRange: DateRange;
  let config: TaboolaBaseReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TaboolaCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', account_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/campaigns_Report.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async requestAllCampaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as TaboolaAPIClient;
    jest.spyOn(TaboolaAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'requestAllCampaigns');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TaboolaCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'undefined',
    {type: 'campaigns', account_id: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, account_id: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get the correct queries', () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}, {account_id: '7890'}]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res.data).toEqual([]);
  });

  it('should get expected data report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(entity.tracking_code).toEqual(
      'utm_source=taboola&utm_medium=cpc&utm_campaign=uvm_health_network_coronavirus_acquisition_web_engagment&utm_content=content_data&utm_term=umt_term_data'
    );
    expect(entity.campaign_id).toEqual('7172377');
    expect(entity.campaign_name).toEqual('The UVM Health Network - Coronavirus - Acquisition - Web Engagement');
    expect(entity.branding_text).toEqual('The University of Vermont Health Network');
    expect(entity.pricing_model).toEqual('CPC');
    expect(entity.campaign_cpc).toEqual(0.5);
    expect(entity.daily_ad_delivery).toEqual('BALANCED');
    expect(entity.spending_limit).toEqual(1000);
    expect(entity.spending_model).toEqual('MONTHLY');
    expect(entity.cpa_goal).toEqual(2);
    expect(entity.spent).toEqual(100);
    expect(entity.bid_type).toEqual('OPTIMIZED_PAGEVIEWS');
    expect(entity.start_date).toEqual('2020-11-19');
    expect(entity.end_date).toEqual('9999-12-31');
    expect(entity.is_active).toBeFalsy();
    expect(entity.status).toEqual('FROZEN');
    expect(entity.objective).toEqual('DRIVE_WEBSITE_TRAFFIC');
    expect(entity.utm).toBeDefined();
  });

  it('should get have  utm_source', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const entity = res.data[0];
    const utm = entity.utm;

    expect(res.data.length).toBeGreaterThan(0);
    expect(utm.campaign).toEqual('uvm_health_network_coronavirus_acquisition_web_engagment');
    expect(utm.content).toEqual('content_data');
    expect(utm.medium).toEqual('cpc');
    expect(utm.source).toEqual('taboola');
    expect(utm.term).toEqual('umt_term_data');
  });
});
