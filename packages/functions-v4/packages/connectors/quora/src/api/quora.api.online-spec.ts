import {QuoraAPIClient} from './quora.api';
import {QuoraAccount, QuoraSubAccount} from '../quora.account';
import {QuoraAuth} from '../auth/quora.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';

describe('Quora API', () => {
  const auth = new QuoraAuth();
  let account: QuoraAccount;
  let adAccount: QuoraSubAccount;
  let client: QuoraAPIClient;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    account = await auth.getAccount(await accountsService.get('quora-5d53917cdb0a467fa9bdd7a991362a7b'));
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

  it('should get daily report', async () => {
    const report = await client.requestReport(adAccount.id, {
      startDate: '2021-05-01',
      endDate: '2023-05-31',
      fields: 'impressions',
      granularity: 'DAY',
      level: 'ACCOUNT',
      conversionTypes: 'Generic',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });

  it('should get non_daily with ACCOUNT level report', async () => {
    const report = await client.requestReport(adAccount.id, {
      startDate: '2021-05-01',
      endDate: '2023-05-31',
      fields: 'conversions,spend',
      level: 'ACCOUNT',
      conversionTypes: 'Generic',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });

  it('should get non_daily with CAMPAIGN level report', async () => {
    const report = await client.requestReport(adAccount.id, {
      startDate: '2021-05-01',
      endDate: '2023-05-31',
      fields: 'campaignId,dailyBudget',
      level: 'CAMPAIGN',
      conversionTypes: 'Generic',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });

  it('should get non_daily with AD_SET level report', async () => {
    const report = await client.requestReport(adAccount.id, {
      startDate: '2021-05-01',
      endDate: '2023-05-31',
      fields: 'adSetId,bidAmount',
      level: 'AD_SET',
      conversionTypes: 'Generic',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });

  it('should get non_daily with AD level report', async () => {
    const report = await client.requestReport(adAccount.id, {
      startDate: '2021-05-01',
      endDate: '2023-05-31',
      fields: 'adId,spend',
      level: 'AD',
      conversionTypes: 'Generic',
    });

    expect(report).toBeDefined();
    expect(report.length).toBeGreaterThan(0);
  });
});
