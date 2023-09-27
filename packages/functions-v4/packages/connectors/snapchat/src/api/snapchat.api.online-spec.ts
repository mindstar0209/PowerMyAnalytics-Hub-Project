import {SnapchatAccount} from '../snapchat.account';
import {SnapchatAPIClient} from './snapchat.api';
import {SnapchatAuth} from '../auth/snapchat.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {formatDateRange} from '../connectors/snapchat/reports/util';

describe('Snapchat API (online)', () => {
  const auth = new SnapchatAuth();
  let client: SnapchatAPIClient;
  let account: SnapchatAccount;
  let adAccountId: string;
  let otherParams: {start: string; end: string};

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    SnapchatAPIClient.rtdb = database();
    const accountSnapshot = await accountsService.get('snapchat-d7648645-61d6-4332-9692-8bd7f44505aa');
    account = await auth.getAccount(accountSnapshot);
    adAccountId = account.adAccounts![0].id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    const dateRange = {
      start: startDate,
      end: new Date(),
    };
    otherParams = formatDateRange(account.adAccounts![0].timezone, dateRange);
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new SnapchatAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new SnapchatAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as SnapchatAccount);

    await expect(badClient.me()).rejects.toThrow(
      new Error(
        'invalid json response body at https://adsapi.snapchat.com/v1/me? reason: Unexpected token u in JSON at position 0'
      )
    );
  });

  it('should get account information', async () => {
    const res = await client.me();

    expect(res).toBeDefined();
  });

  it('should return expected subAccount data', async () => {
    const res = await client.accounts();

    const subAccount = res[0];

    expect(res.length).toBeGreaterThan(0);
    expect(subAccount).toBeDefined();
  });

  it('should return expected for creatives data', async () => {
    const res = await client.requestReports('creatives', undefined, adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should return expected for campaigns data', async () => {
    const res = await client.requestReports('campaigns', undefined, adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should return expected for ads data', async () => {
    const res = await client.requestReports('ads', undefined, adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should return expected for adsquads data', async () => {
    const res = await client.requestReports('adsquads', undefined, adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should return expected stats data', async () => {
    const res = await client.stats(adAccountId, {
      action_report_time: 'conversion',
      breakdown: 'campaign',
      conversion_source_types: 'total,web,app,offline',
      end_time: otherParams.end,
      fields: 'impressions',
      granularity: 'TOTAL',
      start_time: otherParams.start,
    });

    expect(res.data).toBeDefined();
  });
});
