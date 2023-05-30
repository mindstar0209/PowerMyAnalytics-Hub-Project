import {QuoraAPIClient} from './quora.api';
import {QuoraAccount} from '../quora.account';

describe('Quora API', () => {
  const account = {} as QuoraAccount;

  let client: QuoraAPIClient;
  beforeEach(() => {
    client = new QuoraAPIClient(account);
  });

  // TODO: test API methods
});
