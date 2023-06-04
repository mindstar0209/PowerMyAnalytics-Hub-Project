import {QuoraAPIClient} from './quora.api';
import {QuoraAccount, QuoraSubAccount} from '../quora.account';
import {QuoraAuth} from '../auth/quora.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';

describe('Quora API', () => {
  let account: QuoraAccount;
  let adAccount: QuoraSubAccount;
  let client: QuoraAPIClient;
  const auth = new QuoraAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    account = await auth.getAccount(await accountsService.get('quora-5d53917cdb0a467fa9bdd7a991362a7b'));
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new QuoraAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new QuoraAPIClient({token: {access_token: '123'}} as unknown as QuoraAccount);
    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized('Authentication failed.'));
  });

  it('should get account information', async () => {
    const me = await client.me();

    expect(me.id).toEqual(account.id);
    expect(me.publicName).toEqual(account.name);
  });

  it('should get campaigns information', async () => {
    adAccount = account.accounts![0];
    const campaigns = await client.campaigns(adAccount.id);

    expect(campaigns.length).toBeGreaterThan(0);
    expect(campaigns.every(datum => datum['id'])).toBeDefined();
    expect(campaigns.every(datum => datum['name'])).toBeDefined();
  });

  it('should get adAccounts', async () => {
    const adAccounts = await client.accounts();
    const adAccountFromAPI = adAccounts.find(a => a.id === adAccount.id);

    expect(adAccounts.length).toBeGreaterThan(0);
    expect(adAccountFromAPI).toBeDefined();

    expect(adAccounts.every(datum => datum['id'])).toBeDefined();
    expect(adAccounts.every(datum => datum['name'])).toBeDefined();

    if (adAccounts[0].campaigns!.length > 0) {
      expect(adAccounts[0].campaigns!.every(datum => datum['id'])).toBeDefined();
      expect(adAccounts[0].campaigns!.every(datum => datum['name'])).toBeDefined();
    }

    expect(adAccountFromAPI!.id).toEqual(adAccount.id);
    expect(adAccountFromAPI!.name).toEqual(adAccount.name);
    expect(adAccountFromAPI!.currency).toEqual(adAccount.currency);
  });

  it('requestReport should work', async () => {
    const report = await client.requestReport(adAccount.id, {
      level: 'ACCOUNT',
      fields: 'clicks,conversions,impressions,spend,leadsGenerated,formCompletionRate',
      attribution_windows: 'CLICK_28_DAY,VIEW_1_DAY',
      conversionTypes:
        'Generic,AppInstall,Purchase,GenerateLead,CompleteRegistration,AddPaymentInfo,AddToCart,AddToWishlist,InitiateCheckout,Search',
      start_date: '2023-01-01',
      end_date: '2023-01-02',
      granularity: 'DAY',
      offset: 0,
    });
    expect(report).toBeDefined();
  });
});
