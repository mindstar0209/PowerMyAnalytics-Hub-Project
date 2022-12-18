import {EbayAPIClient} from './ebay.api';
import {EbayAccount} from '../ebay.account';
import {DatesComponent} from '@pma/sheets/src/app/components/dates/dates.component';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('Ebay API', () => {
  // ebay-greekinternetmarket
  const account = {
    token: {
      access_token:
        'v^1.1#i^1#r^0#I^3#f^0#p^3#t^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',
      id: 'ebay-greekinternetmarket',
    },
  } as unknown as EbayAccount;

  let dateRange: DateRange;
  let client: EbayAPIClient;

  beforeEach(() => {
    client = new EbayAPIClient(account);
    dateRange = {start: new Date('2020-01-01'), end: new Date()};
  });

  it('request should fail with wrong access token', async () => {
    const user = await client.me();

    expect(user.GetUserResponse.User);
  });

  it(' should get sites report ', async () => {
    const sites = await client.ordersReport(dateRange);

    expect(sites.data.dashboard.daily).toBeDefined();
    expect(Array.isArray(sites.data.dashboard.daily)).toBeTruthy();
  }, 10000);
});
