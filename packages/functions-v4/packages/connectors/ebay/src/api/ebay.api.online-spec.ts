import {EbayAPIClient} from './ebay.api';
import {EbayAccount} from '../ebay.account';

describe('Ebay API', () => {
  const account = {} as EbayAccount;

  let client: EbayAPIClient;
  beforeEach(() => {
    client = new EbayAPIClient(account);
  });

  // TODO: test API methods
});
