import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatConnector} from '../snapchat.connector';
import {SnapchatCampaignsReport} from './campaigns.report';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {setupMockBaseDimensionsReport} from './_base.dimensions.report.spec';

describe('SnapchatCampaignsReport', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;
  let report: SnapchatCampaignsReport;
  let dateRange: DateRange;
  let config: SnapchatReportDataConfig;
  let data: Dictionary;

  beforeEach(() => {
    report = new SnapchatCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', ad_account: '123456'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/campaigns.json')));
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
    new SnapchatCampaignsReport(),
    () => setupMockBaseDimensionsReport(() => data),
    undefined,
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
    setupMockBaseDimensionsReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockBaseDimensionsReport(() => data);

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
    const extras = [
      new PaginationComplexResponse('https://adsapi.snapchat.com/v1/adaccounts/123456/campaigns/cursor=2'),
    ];
    const reportSpyOn = setupMockBaseDimensionsReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {
      ...config,
      page: 'https://adsapi.snapchat.com/v1/adaccounts/123456/campaigns/cursor=1',
    });

    expect(reportSpyOn).toHaveBeenCalledWith(
      'campaigns',
      '123456',
      'https://adsapi.snapchat.com/v1/adaccounts/123456/campaigns/cursor=1'
    );
    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should not contain deleted fields', async () => {
    setupMockBaseDimensionsReport(() => data);

    const res = await report.report(account, dateRange, config);
    const campaign = res.data[0];

    expect(campaign).not.toHaveProperty('id');
    expect(campaign).not.toHaveProperty('name');
    expect(campaign).not.toHaveProperty('status');
    expect(campaign).not.toHaveProperty('daily_budget_micro');
    expect(campaign).not.toHaveProperty('lifetime_spend_cap_micro');
    expect(campaign).not.toHaveProperty('ad_account_id');
  });
});
