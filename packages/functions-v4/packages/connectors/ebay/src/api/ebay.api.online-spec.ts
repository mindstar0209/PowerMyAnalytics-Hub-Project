import {EbayAPIClient} from './ebay.api';
import {EbayAccount} from '../ebay.account';
import {EbayOrdersReportConfig} from '../connectors/ebay/reports/orders.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime} from '@pma/shared/utils/date/date';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {EbayAuth} from '../auth/ebay.auth';

describe('Ebay API', () => {
  // ebay-greekinternetmarket
  // const account = {
  //   token: {
  //     access_token:
  //       'v^1.1#i^1#r^0#f^0#I^3#p^3#t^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',
  //     id: 'ebay-greekinternetmarket',
  //   },
  // } as unknown as EbayAccount;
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
    const sites = await client.ordersReport(dateRange, config);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it(' should get profiles report ', async () => {
    config = {type: 'profiles'};
    const sites = await client.profileReport(dateRange, config);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it(' should get items report ', async () => {
    config = {type: 'items'};
    const sites = await client.itemsReport(dateRange, config);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it(' should get itemsVariation report ', async () => {
    config = {type: 'item_variations'};
    const sites = await client.itemsVarriationReport(dateRange, config);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
    console.log('123', sites);
  }, 10000);
});
