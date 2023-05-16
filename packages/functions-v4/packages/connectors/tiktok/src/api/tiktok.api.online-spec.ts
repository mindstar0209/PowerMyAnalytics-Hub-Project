import {TikTokAPIClient} from './tiktok.api';
import {TikTokAccount} from '../tiktok.account';

describe('TikTok API', () => {
  const account = {} as TikTokAccount;

  let client: TikTokAPIClient;
  beforeEach(() => {
    client = new TikTokAPIClient(account);
  });

  // TODO: test API methods
});
