import {PinterestAPIClient} from './pinterest.api';
import {PinterestAccount} from '../pinterest.account';
import * as httpErrors from 'http-errors';
import {CodedError} from '@pma-functions/shared/src/errors';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {PinterestAuth} from '../auth/pinterest.auth';

describe('Pinterest API', () => {
  let account: PinterestAccount;
  const auth = new PinterestAuth();
  let client: PinterestAPIClient;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<PinterestAccount>('pinterest-584623732786601569');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new PinterestAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new PinterestAPIClient({token: {access_token: ''}} as unknown as PinterestAccount);
    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized());
  });

  it('request to invented path should fail with 404', async () => {
    await expect(client.request('abcdefg')).rejects.toThrow(new CodedError(11, 'API method not found.'));
  });

  it('should get ads report', async () => {
    const adsReport = await client.dimensions('549763457792', 'ads', {page_size: 250});

    expect(adsReport.data).toBeDefined();
  }, 500000);

  it('should get account information', async () => {
    const me = await client.me();

    expect(me.monthly_views).toEqual(2);
    expect(me.business_name).toEqual('Power My Analytics');
    expect(me.username).toEqual('showmeroi');
    expect(me.id).toEqual('584623732786601569');
    expect(me.profile_image.startsWith('https://')).toBeTruthy();
    expect(me.profile_image.endsWith('.png')).toBeTruthy();
  });
});
