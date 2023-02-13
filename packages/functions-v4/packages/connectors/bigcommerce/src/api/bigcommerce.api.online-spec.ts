import {BigCommerceAPIClient} from './bigcommerce.api';
import {BigCommerceAccount} from '../bigcommerce.account';

describe('BigCommerce API', () => {
  const account = {} as BigCommerceAccount;

  let client: BigCommerceAPIClient;
  beforeEach(() => {
    client = new BigCommerceAPIClient(account);
  });

  // TODO: test API methods
});
