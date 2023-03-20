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

  it('should found the user details', async () => {
    const user = await client.user();

    for (const u of user) {
      console.log(u);
    }
    expect(user).toBeDefined();
  });
});
