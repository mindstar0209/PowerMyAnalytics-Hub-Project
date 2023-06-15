import {QuoraAPIClient} from './quora.api';
import {QuoraAccount, QuoraSubAccount} from '../quora.account';
import {QuoraAuth} from '../auth/quora.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('Quora API', () => {
  const auth = new QuoraAuth();
  let account: QuoraAccount;
  let adAccount: QuoraSubAccount;
  let client: QuoraAPIClient;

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

  it('should get campaigns and adAccounts', async () => {
    const adAccounts = await client.accounts();
    adAccount = {
      id: '527765582092854',
      name: 'Power My Analytics',
      campaigns: [
        {id: '422212466350787', name: 'Topics'},
        {id: '422212466375073', name: 'Questions'},
        {id: '422212466375167', name: 'Keywords'},
      ],
      currency: 'USD',
    };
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
    const report = await client.requestReport('527765582092854', {
      endDate: toShortISO(new Date('2021-05-31')),
      fields: 'conversions,conversionRate,clicks,spend,impressions,leadsGenerated,formCompletionRate',
      granularity: 'DAY',
      level: 'ACCOUNT',
      startDate: toShortISO(new Date('2021-05-01')),
      conversionTypes:
        'Generic,AppInstall,Purchase,GenerateLead,CompleteRegistration,AddPaymentInfo,AddToCart,AddToWishlist,InitiateCheckout,Search',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });
});
