import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatConnector} from '../snapchat.connector';
import {SnapchatCampaignsReport} from './campaigns.report';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {extractDataFromFile} from './util';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatReportDataConfig} from './_baseAdAccountsReport';

describe('SnapchatCampaignsReport', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;
  let report: SnapchatCampaignsReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new SnapchatCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', ad_account: '123456'};
    data = new DataResponse(extractDataFromFile('test-assets/campaigns_Report.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockSnapchatAPI {
      async getCampaignsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
    jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getCampaignsReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new SnapchatConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new SnapchatCampaignsReport(),
    () => setupMockReport(() => new DataResponse(extractDataFromFile('test-assets/campaigns_Report.json'))),
    'undefined',
    {type: 'campaigns', ad_account: '123456'}
  );

  it('should fail Ad account not found', async () => {
    const invalidConfig = {...config, ad_account: 'meowmewo'};

    await expect(report.report(account, dateRange, invalidConfig)).rejects.toThrow(
      new UnrecoverableError('Ad account not found')
    );
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{ad_account: '123456'}, {ad_account: '7890'}]);
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should return expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const campaign = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(campaign.campaign_id).toEqual('b0cf1bce-1a26-4d8e-a016-39d58a10e058');
    expect(campaign.campaign_name).toEqual('Drive Traffic To Website');
    expect(campaign.campaign_status).toEqual('ACTIVE');
    expect(campaign.campaign_daily_budget).toEqual(20);
    expect(campaign.lifetime_spend_cap).toEqual(20);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: '1000'});

    expect(reportSpyOn).toHaveBeenCalledWith('1000', '123456');
    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should not contain extras fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.forEach((row: any) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('name');
      expect(row).not.toHaveProperty('status');
      expect(row).not.toHaveProperty('daily_budget_micro');
      expect(row).not.toHaveProperty('lifetime_spend_cap_micro');
      expect(row).not.toHaveProperty('ad_account_id');
    });
  });
});
