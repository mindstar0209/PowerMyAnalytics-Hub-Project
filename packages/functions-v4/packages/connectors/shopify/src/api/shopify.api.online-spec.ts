import {ShopifyAPIClient} from './shopify.api';
import {ShopifyAccount} from '../shopify.account';

describe('Shopify API', () => {
  const account = {} as ShopifyAccount;

  let client: ShopifyAPIClient;
  beforeEach(() => {
    client = new ShopifyAPIClient(account);
  });

  // TODO: test API methods
});
