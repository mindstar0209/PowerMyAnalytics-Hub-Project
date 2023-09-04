import {GoogleAPIClient} from './google.api';
import {GoogleAccount} from '../google.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {GoogleAuth} from '../auth/google.auth';

describe('Google API', () => {
  let account: GoogleAccount;
  let site: string;
  const auth = new GoogleAuth();
  let client: GoogleAPIClient;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<GoogleAccount>('google-100369494734555415588');
    account = await auth.getAccount(accountSnapshot);
    site = account.searchConsoleSites![0];
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new GoogleAPIClient(account);
  });

  it('should get account information', async () => {
    const userinfo = await client.userInfo();
    expect(userinfo).toBeDefined();
  });

  // Google Search Console
  it('should get account sites', async () => {
    const sites = await client.sites();
    expect(sites).toBeDefined();
  });

  it('should get site sitemaps', async () => {
    const sitemaps = await client.sitemaps(site);
    expect(sitemaps).toBeDefined();
  });

  it('should get site search analytics', async () => {
    const analytics = await client.searchAnalyticsQuery(site, {
      startDate: '2023-08-01',
      endDate: '2023-08-02',
      dimensions: ['DATE', 'QUERY'],
      aggregationType: 'BY_PROPERTY',
      type: 'WEB',
      startRow: 0,
      rowLimit: 25000,
      dataState: 'all',
    });
    expect(analytics).toBeDefined();
  });
});
