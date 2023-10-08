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
    const accountSnapshot = await accountsService.get('snapchat-d7648645-61d6-4332-9692-8bd7f44505aa');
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

  it('should get expected sub accounts ', async () => {
    const res = await client.accounts();

    const subAccount = res[0];

    expect(res.length).toBeGreaterThan(0);
    expect(subAccount).toBeDefined();
  });

  it('should get expected creatives', async () => {
    const res = await client.requestReports('creatives', adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should get expected campaigns', async () => {
    const res = await client.requestReports('campaigns', adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should get expected ads', async () => {
    const res = await client.requestReports('ads', adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should get expected adsquads', async () => {
    const res = await client.requestReports('adsquads', adAccountId);

    expect(res.data).toBeDefined();
  });

  it('should get expected stats', async () => {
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
