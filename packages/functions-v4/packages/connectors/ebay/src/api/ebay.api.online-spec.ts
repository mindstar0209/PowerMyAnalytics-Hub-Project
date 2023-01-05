import {EbayAPIClient} from './ebay.api';
import {EbayAccount} from '../ebay.account';
import {EbayOrdersReportConfig} from '../connectors/ebay/reports/orders.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime} from '@pma/shared/utils/date/date';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {EbayAuth} from '../auth/ebay.auth';

describe('Ebay API', () => {
  let account: EbayAccount;
  let dateRange: DateRange;
  let client: EbayAPIClient;
  let config: EbayOrdersReportConfig;
  const auth = new EbayAuth();
  let page: number;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<EbayAccount>('ebay-cellularstore');
    account = await auth.getAccount(accountSnapshot);
  });
  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new EbayAPIClient(account);
    dateRange = {start: new Date(Date.now() - 89 * dayTime), end: new Date(Date.now())};
  });

  it('me should return correct values', async () => {
    const user = await client.me();
    console.log('pip', user.data.GetUserResponse.User);

    expect(user.data.GetUserResponse.User.UserID).toEqual(account.id);
    expect(user.data.GetUserResponse.User.Email).toEqual(account.name);
  });

  it(' should get order report ', async () => {
    page = 0;
    const orders = await client.ordersReport(dateRange, page);

    expect(orders.data).toBeDefined();
    expect(Array.isArray(orders.data)).toBeTruthy();
  }, 10000);

  it(' should get profiles report ', async () => {
    config = {type: 'profiles'};
    const sites = await client.profileReport();

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it(' should get items report ', async () => {
    config = {type: 'items', page: 1};
    const items = await client.items(dateRange, config.page);
    console.log('items report', items);

    expect(items.data).toBeDefined();
    expect(Array.isArray(items.data)).toBeTruthy();
  }, 10000);
});
