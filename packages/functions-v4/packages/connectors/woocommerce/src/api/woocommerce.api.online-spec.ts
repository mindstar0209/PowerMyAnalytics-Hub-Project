import {WooCommerceAPIClient} from './woocommerce.api';
import {WooCommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('WooCommerce API', () => {
  const account = {
    // woocommerce-www-caffelab-it
    token: {
      consumerKey: 'ck_5352f2cf5298cb8bed1ad06bf366fdf598964c43',
      consumerSecret: 'cs_568642aa8cb88d7e0d6b49d86c7a0b68468bdd01',
      siteAddress: 'www.caffelab.it',
    },
  } as unknown as WooCommerceAccount;

  let client: WooCommerceAPIClient;

  const dateRange: DateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
  const params = {per_page: 100, page: 1};
  let settingsSpy: jest.SpyInstance;

  beforeEach(() => {
    client = new WooCommerceAPIClient(account);
    settingsSpy = jest.spyOn(client, 'settings');
  });

  it('should call settings', async () => {
    await client.settings();

    expect(settingsSpy).toHaveBeenCalled();
  });

  it('should get customers report', async () => {
    const customers = await client.customersReport(params);

    expect(customers.data.length).toBeGreaterThan(0);
  });

  it('should get inventory report', async () => {
    const inventory = await client.inventoryReport(params);

    expect(inventory.data.length).toBeGreaterThan(0);
  });

  it('should get orders and line items report', async () => {
    const ordersAndLineItems = await client.ordersAndLineItemsReport({...dateRange, ...params});

    expect(ordersAndLineItems.data.length).toBeGreaterThan(0);
  }, 10000);
});
