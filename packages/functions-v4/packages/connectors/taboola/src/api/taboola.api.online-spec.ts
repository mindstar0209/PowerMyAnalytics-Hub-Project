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
  let subAccount: string;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);

  const otherParams = {
    start_date: toShortISO(startDate),
    end_date: toShortISO(new Date()),
  };

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('taboola-taboolaaccount-fletcherallenhcgmailcom');
    account = await auth.getAccount(accountSnapshot);
    subAccount = extractAccounts(account)[0].id;
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new TaboolaAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new TaboolaAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as TaboolaAccount);

    await expect(badClient.me()).rejects.toThrow(new Error('Unknown error, check log for response'));
  }, 10000);

  it('should get account', async () => {
    const res = await client.me();

    expect(res).toBeDefined();
  }, 10000);

  it('should return expected for accounts data', async () => {
    const res = await client.accounts();

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for topContent data', async () => {
    const res = await client.topContent(subAccount, otherParams);

    expect(res.data).toBeDefined();
  }, 15000);

  it('should return expected for summaryByCampaign data', async () => {
    const res = await client.summaryByCampaign(subAccount, otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (platform_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(subAccount, 'platform_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 15000);

  it('should return expected for summaryByBreakdowns (site_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(subAccount, 'site_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (country_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(subAccount, 'country_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (summary_audience) data', async () => {
    const res = await client.summaryByBreakdowns(subAccount, 'user_segment_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for campaigns data', async () => {
    const res = await client.campaigns(subAccount);

    expect(res.data).toBeDefined();
  }, 10000);
});
