import {SnapchatAccount} from '../snapchat.account';
import {SnapchatAPIClient} from './snapchat.api';
import * as httpErrors from 'http-errors';
import {SnapchatAuth} from '../auth/snapchat.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('Snapchat API', () => {
  const auth = new SnapchatAuth();
  let client: SnapchatAPIClient;
  let account: SnapchatAccount;
  const adAccountId = '3bf73755-f832-4bcb-b1db-30eb20bd1270';

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    SnapchatAPIClient.rtdb = database();
    const accountSnapshot = await accountsService.get('snapchat-d7648645-61d6-4332-9692-8bd7f44505aa');
    account = await auth.getAccount(accountSnapshot);
  }, 100000);

  beforeEach(() => {
    client = new SnapchatAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new SnapchatAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as SnapchatAccount);

    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized());
  });

  it('should get account information', async () => {
    const res = await client.me();

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });

  it('should return expected subAccount data', async () => {
    const res = await client.getActiveAccounts();

    const subAccount = res[0];

    expect(res.length).toBeGreaterThan(0);
    expect(subAccount).toBeDefined();
  });

  it('should return expected for creativesReport data', async () => {
    const res = await client.getCreativesReport(undefined, adAccountId);

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });

  it('should return expected for campaignsReport data', async () => {
    const res = await client.getCampaignsReport(undefined, adAccountId);

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });

  it('should return expected for adsReport data', async () => {
    const res = await client.getAdsReport(undefined, adAccountId);

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });

  it('should return expected for adsquadsReport data', async () => {
    const res = await client.adsquadsReport(undefined, adAccountId);

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });

  it('should return expected getStatsReport data', async () => {
    const res = await client.getStatsReport(adAccountId, {
      action_report_time: 'conversion',
      breakdown: 'ad',
      conversion_source_types: 'total,web,app,offline',
      end_time: '2021-05-27T00:00:00-07:00',
      fields: 'impressions',
      granularity: 'DAY',
      start_time: '2021-04-27T00:00:00-07:00',
    });

    expect(res.data).toBeDefined();
    expect(res).toBeInstanceOf(DataResponse);
  });
});
