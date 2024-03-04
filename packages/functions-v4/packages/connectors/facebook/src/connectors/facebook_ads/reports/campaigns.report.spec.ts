import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsCampaignsReport} from './campaigns.report';
import {effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {FacebookAPIClient} from '../../../api/facebook.api';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsCampaignsReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAccount;

  let report: FacebookAdsCampaignsReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', account: account.accounts![0].id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/campaigns.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAPIClient {
      async campaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAPIClient() as unknown as FacebookAPIClient;
    jest.spyOn(FacebookAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'campaigns');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new FacebookAdsCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const first = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(first.campaign_id).toEqual('6125256952812');
    expect(first.campaign_name).toEqual('Tourism North East - Feast High Country');
    expect(first.campaign_status).toEqual('ACTIVE');
    expect(first.budget_remaining).toEqual(300);
    expect(first.daily_budget).toEqual(400);
    expect(first.lifetime_budget).toEqual(500);
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
      expect(row).not.toHaveProperty('name');
      expect(row).not.toHaveProperty('status');
    });
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-page-2'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {after: 'next-page'}});

    expect(reportSpyOn).toHaveBeenCalledWith(
      '456',
      expect.any(Array),
      {
        effective_status: effectiveStatus,
        limit: 500,
      },
      'next-page'
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
