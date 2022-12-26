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

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('ebay-greekinternetmarket');
    //TODO check how to add site property to EbayAccount
    // @ts-ignore
    account = await auth.getAccount(accountSnapshot);
  });
  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new EbayAPIClient(account);
    dateRange = {start: new Date(Date.now() - 89 * dayTime), end: new Date(Date.now())};
  });

  it('request should fail with wrong access token', async () => {
    const user = await client.me();

    expect(user.GetUserResponse.User);
  });

  it(' should get order report ', async () => {
    config = {type: 'orders'};
    const orders = await client.ordersReport(dateRange, config);

    expect(orders.data).toBeDefined();
    expect(Array.isArray(orders.data)).toBeTruthy();
  }, 10000);

  it(' should get profiles report ', async () => {
    config = {type: 'profiles'};
    const sites = await client.profileReport(dateRange, config);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it(' should get items report ', async () => {
    config = {type: 'items'};
    const items = await client.items(dateRange, config);

    expect(items.data).toBeDefined();
    expect(Array.isArray(items.data)).toBeTruthy();
  }, 10000);

  // it(' should get itemsVariation report ', async () => {
  //   config = {type: 'item_variations'};
  //   const itemsVariation = await client.itemsVarriationReport(dateRange, config);
  //
  //   expect(itemsVariation.data).toBeDefined();
  //   expect(Array.isArray(itemsVariation.data)).toBeTruthy();
  // }, 10000);
});
