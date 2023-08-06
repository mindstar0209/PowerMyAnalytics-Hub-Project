import {GoogleAPIClient} from './google.api';
import {GoogleAccount} from '../google.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {GoogleAuth} from '../auth/google.auth';

describe('Google API', () => {
  let account: GoogleAccount;
  const auth = new GoogleAuth();
  let client: GoogleAPIClient;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<GoogleAccount>('google-100369494734555415588');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new GoogleAPIClient(account);
  });

  it('should get account information', async () => {
    const userinfo = await client.userInfo();
    expect(userinfo).toBeDefined();
  });
});
