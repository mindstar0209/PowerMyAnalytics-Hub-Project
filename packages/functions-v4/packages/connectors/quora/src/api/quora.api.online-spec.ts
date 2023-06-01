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
    const accountSnapshot = await accountsService.get('quora-5d53917cdb0a467fa9bdd7a991362a7b');
    account = await auth.getAccount(accountSnapshot);
    adAccount = {
      campaigns: [
        {id: '422212466350787', name: 'Topics'},
        {id: '422212466375073', name: 'Questions'},
        {id: '422212466375167', name: 'Keywords'},
      ],
      currency: 'USD',
      name: 'Power My Analytics',
      id: '527765582092854',
    };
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
    const campaigns = await client.getCampaigns(adAccount.id);

    expect(campaigns.every(datum => datum['id'])).toBeTruthy();
    expect(campaigns.every(datum => datum['name'])).toBeTruthy();
    expect(campaigns.length).toBeGreaterThan(0);
  });

  it('should get adAccounts', async () => {
    const adAccounts = await client.accounts();
    const adAccountFromAPI = adAccounts.find(a => a.id === adAccount.id);

    expect(adAccountFromAPI).toBeDefined();

    expect(adAccounts.every(datum => datum['id'])).toBeTruthy();
    expect(adAccounts.every(datum => datum['name'])).toBeTruthy();
    expect(adAccounts.length).toEqual(1);

    expect(adAccountFromAPI!.id).toEqual(adAccount.id);
    expect(adAccountFromAPI!.name).toEqual(adAccount.name);
    expect(adAccountFromAPI!.currency).toEqual(adAccount.currency);
  });
});
