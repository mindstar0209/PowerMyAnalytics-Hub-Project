import {AppleSearchAdsAPIClient} from './applesearchads.api';
import {AppleSearchAdsAccount} from '../applesearchads.account';
import {AppleSearchAdsAuth} from '../auth/applesearchads.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('AppleSearchAds API', () => {
  let account = {} as AppleSearchAdsAccount;
  let client: AppleSearchAdsAPIClient;
  const auth = new AppleSearchAdsAuth();
  let dateRange: DateRange;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<AppleSearchAdsAccount>('applesearchads-2982550');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-03-22'), end: new Date('2023-04-21')};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AppleSearchAdsAPIClient(account);
  });

  it('should get getUser', async () => {
    const user = await client.getUser();
    expect(user).toBeDefined();
  }, 10000);

  it('should get campaigns', async () => {
    const campaigns = await client.getCampaigns();
    expect(campaigns).toBeDefined();
  });

  it('should return dimension report', async () => {
    const dimensions = await client.dimensionsReport('campaigns/find');
    expect(dimensions).toBeDefined();
  }, 10000);

  it('should return dimension report', async () => {
    let body: any = {
      pagination: {
        limit: 1000,
        offset: 0,
      },
    };

    const selector = {
      ...body,
      orderBy: [{field: 'impressions', sortOrder: 'ASCENDING'}],
    };
    body = {
      selector,
      startTime: toShortISO(dateRange.start),
      endTime: toShortISO(dateRange.end),
      granularity: 'DAILY',
    };

    const insights = await client.insightsReport('reports/campaigns', body);
    console.log(insights);
    expect(insights).toBeDefined();
  }, 10000);
});
