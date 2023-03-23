import {WoocommerceAPIClient} from './woocommerce.api';
import {WoocommerceAccount} from '../woocommerce.account';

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
  beforeEach(() => {
    client = new WoocommerceAPIClient(account);
  });

  it('should get user settings from endpoint', async () => {
    const userSettings = await client.user();

    for (const settings of userSettings) {
      expect(settings.id).toBeDefined();
    }
  });

  it('should get customers report', async () => {
    const customers = await client.customersReport(account);

    expect(customers.data.length).toBeGreaterThan(0);
  });

  it('shuold get inventory report', async () => {
    const inventory = await client.inventoryReport(account);

    console.log(inventory);
    expect(inventory.data.length).toBeGreaterThan(0);
  });
});
