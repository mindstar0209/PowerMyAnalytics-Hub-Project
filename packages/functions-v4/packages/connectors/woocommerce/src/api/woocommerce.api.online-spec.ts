import {WoocommerceAPIClient} from './woocommerce.api';
import {WoocommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('Woocommerce API', () => {
  const account = {
    // woocommerce-realconservera-com
    token: {
      consumerKey: 'ck_f54ec89dcbde1bc097ef5aaa47091e0eefd01b34',
      consumerSecret: 'cs_84d10b7fbed4ef4a5bd8e35f58087ee869ccf7c2',
      siteAddress: 'realconservera.com',
    },
  } as unknown as WoocommerceAccount;

  let client: WoocommerceAPIClient;
  let dateRange: DateRange;

  beforeEach(() => {
    client = new WoocommerceAPIClient(account);
  });

  it('should get user settings from endpoint', async () => {
    const userSettings = await client.userSettings();

    console.log('logging user settings', userSettings);
    expect(userSettings.length).toBeGreaterThan(0);
  });

  it('should get customers report', async () => {
    const customers = await client.customersReport(1);

    expect(customers.data.length).toBeGreaterThan(0);
  });

  it('shuold get inventory report', async () => {
    const inventory = await client.inventoryReport(1);

    expect(inventory.data.length).toBeGreaterThan(0);
  });

  it('should get orders and line items report', async () => {
    dateRange = dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    const ordersAndLineItems = await client.ordersAndLineItemsReport(dateRange, 1);

    console.log(ordersAndLineItems);

    expect(ordersAndLineItems.data.length).toBeGreaterThan(0);
  }, 10000);
});
