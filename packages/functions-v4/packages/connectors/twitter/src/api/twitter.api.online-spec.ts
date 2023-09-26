import {TwitterAPIClient} from './twitter.api';
import {TwitterAccount} from '../twitter.account';

describe('Twitter API', () => {
  const account = {} as TwitterAccount;

  let client: TwitterAPIClient;
  beforeEach(() => {
    client = new TwitterAPIClient(account);
  });

  // TODO: test API methods
});
