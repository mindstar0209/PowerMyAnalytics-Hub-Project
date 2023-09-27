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

    const accountSnapshot = await accountsService.get('twitter-1057843424');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(() => {
    client = new TwitterAPIClient(account);
  });

  it('should get account', async () => {
    const account = await client.accountInfo();

    expect(account.id_str).toEqual('1057843424');
    expect(account.name).toEqual('Power My Analytics');
    expect(account.email).toEqual('social@powermyanalytics.com');
    expect(account.profile_image_url_https).toBeDefined();
  });

  it('should get accounts', async () => {
    const accounts = await client.accounts();

    expect(accounts.length).toBeGreaterThan(0);
  });

  it('should get adAccount promotable users', async () => {
    const accounts = await client.promotableUsers(account.adAccount!);

    expect(accounts.length).toBeGreaterThan(0);
  });

  it('should get adAccount tweets', async () => {
    const tweets = await client.tweets(account);

    expect(tweets.length).toBeGreaterThan(0);
  });
});
