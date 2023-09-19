import {TaboolaAPIClient} from './taboola.api';
import {TaboolaAccount} from '../taboola.account';
import {TaboolaAuth} from '../auth/taboola.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('Taboola API (online)', () => {
  const auth = new TaboolaAuth();
  let client: TaboolaAPIClient;
  let account: TaboolaAccount;
  const adAccountId = 'taboolaaccount-fletcherallenhcgmailcom';

  const otherParams = {
    start_date: toShortISO(new Date('2021-04-27')),
    end_date: toShortISO(new Date('2021-04-28')),
  };

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('taboola-taboolaaccount-fletcherallenhcgmailcom');
    account = await auth.getAccount(accountSnapshot);
  }, 15000);

  beforeEach(() => {
    client = new TaboolaAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new TaboolaAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as TaboolaAccount);

    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized('invalid_token - Failed to decode token'));
  }, 10000);

  it('should return correct info about account', async () => {
    const res = await client.me();

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for getAccounts data', async () => {
    const res = await client.getAccounts();

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for requestTopContent data', async () => {
    const res = await client.requestTopContent(adAccountId, otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for requestCampaignSummary data', async () => {
    const res = await client.requestCampaignSummary(adAccountId, otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (platform_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'platform_breakdown', otherParams);

    expect(res.data).toBeDefined();
  }, 10000);

  it('should return expected for summaryByBreakdowns (site_breakdown) data', async () => {
    const res = await client.summaryByBreakdowns(adAccountId, 'site_breakdown', {
      ...otherParams,
      end_date: toShortISO(new Date('2021-04-29')),
    });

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
    const res = await client.requestAllCampaigns(adAccountId);

    expect(res.data).toBeDefined();
  }, 10000);
});
