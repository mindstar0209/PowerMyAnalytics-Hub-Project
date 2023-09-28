import {SnapchatAccount} from '../snapchat.account';
import {SnapchatAPIClient} from './snapchat.api';
import {SnapchatAuth} from '../auth/snapchat.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';

describe('Snapchat API (online)', () => {
  const auth = new SnapchatAuth();
  let client: SnapchatAPIClient;
  let account: SnapchatAccount;
  let adAccountId: string;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    SnapchatAPIClient.rtdb = database();
    const accountSnapshot = await accountsService.get('snapchat-385e7b61-15a4-4d09-8e32-751bdd05b2c4');
    account = await auth.getAccount(accountSnapshot);
    adAccountId = account.adAccounts![0].id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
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
      granularity: 'TOTAL',
      breakdown: 'campaign',
      conversion_source_types: 'total,web,app,offline',
      start_time: '2023-09-18T00:00:00-05:00',
      end_time: '2023-09-25T00:00:00-05:00',
      fields: '',
    });

    expect(res.data).toBeDefined();
  });
});
