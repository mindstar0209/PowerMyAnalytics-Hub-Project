import {WooCommerceAPIClient} from './woocommerce.api';
import {WooCommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('WooCommerce API', () => {
  const account = {
    // woocommerce-realconservera-com
    token: {
      consumerKey: 'ck_f54ec89dcbde1bc097ef5aaa47091e0eefd01b34',
      consumerSecret: 'cs_84d10b7fbed4ef4a5bd8e35f58087ee869ccf7c2',
      siteAddress: 'realconservera.com',
    },
  } as unknown as WooCommerceAccount;

  let client: WooCommerceAPIClient;
  let dateRange: DateRange;
  const params = {per_page: 100, page: 1};

  beforeEach(() => {
    client = new WooCommerceAPIClient(account);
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
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    const ordersAndLineItems = await client.ordersAndLineItemsReport({...dateRange, ...params});

    expect(ordersAndLineItems.data.length).toBeGreaterThan(0);
  }, 10000);
});
