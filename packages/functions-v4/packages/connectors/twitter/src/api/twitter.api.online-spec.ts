import {TwitterAPIClient} from './twitter.api';
import {TwitterAccount} from '../twitter.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {TwitterAuth} from '../auth/twitter.auth';

describe('Twitter API', () => {
  let account: TwitterAccount;
  let client: TwitterAPIClient;

  const auth = new TwitterAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());

    const accountSnapshot = await accountsService.get('twitter-1486062273844154373');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(() => {
    client = new TwitterAPIClient(account);
  });

  it('should get account', async () => {
    const account = await client.accountInfo();

    expect(account.id_str).toEqual('1486062273844154373');
    expect(account.name).toEqual('Good Employee Heather');
    expect(account.email).toEqual('heather.soersdal@powermyanalytics.com');
    expect(account.profile_image_url_https).toBeDefined();
  });

  it('should get accounts', async () => {
    const accounts = await client.accounts();

    expect(accounts.length).toBeGreaterThan(0);
  });

  it('should get ad account tweets', async () => {
    const adAccount = await client.accounts();
    const tweets = await client.tweets(adAccount[0].id);

    expect(tweets.length).toBeGreaterThan(0);
  });
});
