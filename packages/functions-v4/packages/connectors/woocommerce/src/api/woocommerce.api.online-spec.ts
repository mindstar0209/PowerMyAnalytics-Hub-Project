import {WoocommerceAPIClient} from './woocommerce.api';
import {WoocommerceAccount} from '../woocommerce.account';

describe('Woocommerce API', () => {
  const account = {} as WoocommerceAccount;

  let client: WoocommerceAPIClient;
  beforeEach(() => {
    client = new WoocommerceAPIClient(account);
  });

  // TODO: test API methods
});
