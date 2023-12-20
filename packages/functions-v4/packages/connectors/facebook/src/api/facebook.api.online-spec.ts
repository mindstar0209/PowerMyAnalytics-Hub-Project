import {FacebookAdsAPIClient} from './facebook.api';
import {FacebookAdsAccount, FacebookAdsSubAccount} from '../facebook.account';
import {FacebookAdsAuth} from '../auth/facebook.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';

describe('FacebookAds API', () => {
  const auth = new FacebookAdsAuth();
  let client: FacebookAdsAPIClient;
  let account: FacebookAdsAccount;
  let subAccount: FacebookAdsSubAccount;

  const startDate = new Date();
  const endDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  const start_time = Math.floor(startDate.getTime() / 1000);
  const end_time = Math.floor(endDate.getTime() / 1000);

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<FacebookAdsAccount>('facebook-831481303602318');
    account = await auth.getAccount(accountSnapshot);
    subAccount = account.accounts.splice(0, 1)[0];
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new FacebookAdsAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new FacebookAdsAPIClient({
      token: {access_token: 'meowmeowmeow'},
    } as unknown as FacebookAdsAccount);

    await expect(badClient.me()).rejects.toThrow(new Error('Invalid OAuth access token - Cannot parse access token'));
  }, 10000);

  it('should get account', async () => {
    const res = await client.me();

    expect(res).toBeDefined();
  }, 10000);

  it('should return expected for accounts data', async () => {
    const res = await client.accounts();

    expect(res).toBeDefined();
  }, 10000);

  it('should get insights', async () => {
    const res = await client.insights(subAccount.id, ['campaign_name', 'impressions', 'reach', 'spend'], {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ads', async () => {
    const res = await client.ads(
      subAccount.id,
      ['status', 'creative', 'adset_id', 'preview_shareable_link', 'bid_amount', 'created_time', 'name'],
      {}
    );

    expect(res).toBeDefined();
  }, 10000);

  it('should get ad sets', async () => {
    const res = await client.adSets(subAccount.id, ['adset_name', 'click_attribution'], {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get campaigns', async () => {
    const res = await client.campaigns(subAccount.id, ['campaign_name', 'campaign_status'], {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ad creatives', async () => {
    const res = await client.adCreatives(subAccount.id, ['body', 'call_to_action_type'], {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ad images', async () => {
    const res = await client.adImages(subAccount.id, ['image_url'], {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get pixels', async () => {
    const res = await client.pixels(subAccount.id, ['creator_name', 'configName']);

    expect(res).toBeDefined();
  }, 10000);

  it('should get stats', async () => {
    const pixels = await client.pixels(subAccount.id);
    const pixel = pixels.data[0];

    const res = await client.stats(pixel.id, {
      aggregation: 'event',
      start_time,
      end_time,
    });

    expect(res).toBeDefined();
  }, 10000);
});
