import {TaboolaAPIClient} from './taboola.api';
import {TaboolaAccount} from '../taboola.account';
import {TaboolaAuth} from '../auth/taboola.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {toShortISO} from '@pma/shared/utils/date/date';
import {extractAccounts} from '../connectors/taboola/reports/util';

describe('Taboola API', () => {
  const auth = new TaboolaAuth();
  let client: TaboolaAPIClient;
  let account: TaboolaAccount;
  let adAccountId: string;

  const otherParams = {
    start_date: toShortISO(new Date('2021-05-01')),
    end_date: toShortISO(new Date('2021-05-07')),
  };

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('taboola-taboolaaccount-fletcherallenhcgmailcom');
    account = await auth.getAccount(accountSnapshot);
    adAccountId = extractAccounts(account)[0].id;
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new TaboolaAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new TaboolaAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as TaboolaAccount);

    await expect(badClient.me()).rejects.toThrow(new Error('Unknown error, check log for response'));
  }, 10000);

  it('should get account data', async () => {
    const res = await client.me();

    expect(res).toBeDefined();
  }, 10000);

  it('should return expected for getAccounts data', async () => {
    const res = await client.accounts();

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for requestTopContent data', async () => {
    const res = await client.topContent(adAccountId, otherParams);

    expect(res.data).toBeDefined();
  }, 15000);

  it('should return expected for requestCampaignSummary data', async () => {
    const res = await client.summaryByCampaign(adAccountId, otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (platform_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'platform_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 15000);

  it('should return expected for summaryByBreakdowns (site_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'site_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (country_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'country_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (summary_audience) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'user_segment_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for requestAllCampaigns data', async () => {
    const res = await client.campaigns(adAccountId);

    expect(res.data).toBeDefined();
  }, 10000);
});
