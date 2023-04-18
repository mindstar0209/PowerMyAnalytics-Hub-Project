import {WooCommerceAPIClient} from './woocommerce.api';
import {WooCommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('WooCommerce API', () => {
  const account = {
    // woocommerce-realconservera-com
    token: {
      consumerKey: 'ck_f54ec89dcbde1bc097ef5aaa47091e0eefd01b34',
      consumerSecret: process.env.WOOCOMMERCE_CONSUMER_SECRET,
      siteAddress: 'realconservera.com',
    },
  } as unknown as WooCommerceAccount;

  let client: WooCommerceAPIClient;
  let dateRange: DateRange;

  beforeEach(() => {
    client = new WooCommerceAPIClient(account);
  });

  // it('should get user settings from endpoint', async () => {
  //   const userSettings = await client.userSettings();
  //
  //   expect(userSettings.length).toBeGreaterThan(0);
  // });

  it('should get customers report', async () => {
    const customers = await client.customersReport(1);

    expect(customers.data.length).toBeGreaterThan(0);
  });

  it('shuold get inventory report', async () => {
    const inventory = await client.inventoryReport(1);

    expect(inventory.data.length).toBeGreaterThan(0);
  });

  it('should get orders and line items report', async () => {
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    const ordersAndLineItems = await client.ordersAndLineItemsReport({...dateRange, per_page: 100, page: 1});

    console.log(ordersAndLineItems);

    expect(ordersAndLineItems.data.length).toBeGreaterThan(0);
  }, 10000);
});
