import {TaboolaAPIClient} from './taboola.api';
import {TaboolaAccount} from '../taboola.account';

describe('Taboola API', () => {
  const account = {} as TaboolaAccount;

  let client: TaboolaAPIClient;
  beforeEach(() => {
    client = new TaboolaAPIClient(account);
  });

  // TODO: test API methods
});
