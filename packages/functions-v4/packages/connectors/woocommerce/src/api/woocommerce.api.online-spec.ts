import {WooCommerceAPIClient} from './woocommerce.api';
import {WooCommerceAccount} from '../woocommerce.account';

describe('WooCommerce API', () => {
  const account = {} as WooCommerceAccount;

  let client: WooCommerceAPIClient;
  beforeEach(() => {
    client = new WooCommerceAPIClient(account);
  });

  // TODO: test API methods
});
