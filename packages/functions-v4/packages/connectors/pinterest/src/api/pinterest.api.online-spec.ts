import {PinterestAPIClient} from './pinterest.api';
import {PinterestAccount} from '../pinterest.account';
import * as httpErrors from 'http-errors';
import {CodedError} from '@pma-functions/shared/src/errors';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {PinterestAuth} from '../auth/pinterest.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AsyncComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('Pinterest API', () => {
  let account: PinterestAccount;
  const auth = new PinterestAuth();
  let client: PinterestAPIClient;
  let dateRange: DateRange;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<PinterestAccount>('pinterest-584623732786601569');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date(), end: new Date()};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new PinterestAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new PinterestAPIClient({token: {access_token: ''}} as unknown as PinterestAccount);
    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized());
  });

  it('request to invented path should fail with 404', async () => {
    await expect(client.request('abcdefg')).rejects.toThrow(new CodedError(11, 'API method not found.'));
  });

  it('should get advertisers', async () => {
    const advertisers = await client.advertisers();

    expect(advertisers).toBeDefined();
  }, 500000);

  it('should get dimensions', async () => {
    const adsReport = await client.dimensions('549763457792', 'ads', {page_size: 250});

    expect(adsReport.data).toBeDefined();
  }, 500000);

  it('should create async report', async () => {
    const body = {
      granularity: 'TOTAL',
      level: 'CAMPAIGN',
      click_window_days: 1,
      engagement_window_days: 1,
      view_window_days: 1,
      conversion_report_time: 'TIME_OF_AD_ACTION',
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      columns: ['CAMPAIGN_ID'],
    };
    const advertisers = await client.asyncDeliveryMetrics('549763457792', body);

    expect(advertisers.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should get account information', async () => {
    const me = await client.me();

    expect(me.monthly_views).toEqual(3);
    expect(me.business_name).toEqual('Power My Analytics');
    expect(me.username).toEqual('showmeroi');
    expect(me.id).toEqual('584623732786601569');
    expect(me.profile_image.startsWith('https://')).toBeTruthy();
    expect(me.profile_image.endsWith('.png')).toBeTruthy();
  });
});
