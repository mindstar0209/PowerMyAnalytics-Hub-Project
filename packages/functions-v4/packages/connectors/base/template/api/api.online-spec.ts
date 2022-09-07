import {__PROVIDER_NAME__APIClient} from './__PROVIDER_TYPE__.api';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';

describe('__PROVIDER_NAME__ API', () => {
  const account = {} as __PROVIDER_NAME__Account;

  let client: __PROVIDER_NAME__APIClient;
  beforeEach(() => {
    client = new __PROVIDER_NAME__APIClient(account);
  });

  // TODO: test API methods
});
