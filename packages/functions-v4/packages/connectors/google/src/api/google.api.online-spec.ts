import {GoogleAPIClient} from './google.api';
import {GoogleAccount} from '../google.account';

describe('Google API', () => {
  const account = {} as GoogleAccount;

  let client: GoogleAPIClient;
  beforeEach(() => {
    client = new GoogleAPIClient(account);
  });

  // TODO: test API methods
});
