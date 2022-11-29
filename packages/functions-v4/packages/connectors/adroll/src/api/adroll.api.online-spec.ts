import {AdRollAPIClient} from './adroll.api';
import {AdRollAccount} from '../adroll.account';

describe('AdRoll API', () => {
  const account = {} as AdRollAccount;

  let client: AdRollAPIClient;
  beforeEach(() => {
    client = new AdRollAPIClient(account);
  });

  // TODO: test API methods
});
