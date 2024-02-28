import {FacebookAPIClient} from './facebook.api';
import {FacebookAccount, FacebookAdsSubAccount} from '../facebook.account';
import {FacebookAuth} from '../auth/facebook.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {
  adsetsFields,
  adsFields,
  campaignsFields,
  creativesFields,
  imagesFields,
  insightsFields,
  pixelsFields,
} from '../connectors/facebook_ads/constants';

describe('Facebook API', () => {
  const auth = new FacebookAuth();
  let client: FacebookAPIClient;
  let account: FacebookAccount;
  let subAccount: FacebookAdsSubAccount;

  const startDate = new Date();
  const endDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  const start_time = Math.floor(startDate.getTime() / 1000);
  const end_time = Math.floor(endDate.getTime() / 1000);

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<FacebookAccount>('facebook-831481303602318');
    account = await auth.getAccount(accountSnapshot);
    subAccount = account.accounts![0];
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new FacebookAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new FacebookAPIClient({
      token: {access_token: 'meowmeowmeow'},
    } as unknown as FacebookAccount);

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
    const res = await client.insights(subAccount.id, insightsFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ads', async () => {
    const res = await client.ads(subAccount.id, adsFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get adsets', async () => {
    const res = await client.adsets(subAccount.id, adsetsFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get campaigns', async () => {
    const res = await client.campaigns(subAccount.id, campaignsFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ad creatives', async () => {
    const res = await client.creatives(subAccount.id, creativesFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get ad images', async () => {
    const res = await client.images(subAccount.id, imagesFields, {});

    expect(res).toBeDefined();
  }, 10000);

  it('should get pixels', async () => {
    const res = await client.pixels(subAccount.id, pixelsFields);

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
