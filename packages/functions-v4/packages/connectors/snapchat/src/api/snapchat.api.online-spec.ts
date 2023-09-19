import {SnapchatAPIClient} from './snapchat.api';
import {SnapchatAccount} from '../snapchat.account';

describe('Snapchat API', () => {
  const account = {} as SnapchatAccount;

  let client: SnapchatAPIClient;
  beforeEach(() => {
    client = new SnapchatAPIClient(account);
  });

  // TODO: test API methods
});
