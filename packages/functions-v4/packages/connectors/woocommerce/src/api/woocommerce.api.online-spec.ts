import {WoocommerceAPIClient} from './woocommerce.api';
import {WoocommerceAccount} from '../woocommerce.account';

describe('Woocommerce API', () => {
  const account = {} as WoocommerceAccount;

  let client: WoocommerceAPIClient;
  beforeEach(() => {
    client = new WoocommerceAPIClient(account);
  });

  it('should found the user details', async () => {
    const user = await client.user();

    expect(user).toBeDefined();
  });
});
