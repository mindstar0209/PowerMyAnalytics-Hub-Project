import {BigcommerceAPIClient} from './bigcommerce.api';
import {BigcommerceAccount} from '../bigcommerce.account';

describe('Bigcommerce API', () => {
  const account = {} as BigcommerceAccount;

  let client: BigcommerceAPIClient;
  beforeEach(() => {
    client = new BigcommerceAPIClient(account);
  });

  // TODO: test API methods
});
