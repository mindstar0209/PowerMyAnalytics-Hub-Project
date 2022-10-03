import {PinterestAPIClient} from './pinterest.api';
import {PinterestAccount} from '../pinterest.account';
import * as httpErrors from 'http-errors';
import {CodedError} from '@pma-functions/shared/src/errors';

describe('Pinterest API', () => {
  const account = {
    token: {
      access_token:
        'MTQ1MTA2ODo1ODQ2MjM3MzI3ODY2MDE1Njk6MTM5NzIyOTIwfDE2Mzg5MTE3ODQ6MC0tM2NmOTdiODg3NmY2MjY2MGJlM2YwMmY0YjA4ODBiMmI=',
    },
  } as unknown as PinterestAccount;

  let client: PinterestAPIClient;
  beforeEach(async () => {
    client = new PinterestAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new PinterestAPIClient({token: {access_token: ''}} as unknown as PinterestAccount);
    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized());
  });

  it('request to invented path should fail with 404', async () => {
    await expect(client.request('abcdefg')).rejects.toThrow(new CodedError(11, 'API method not found.'));
  });

  it('should get account information', async () => {
    const me = await client.me();
    expect(me.first_name).toEqual('Power My Analytics');
    expect(me.last_name).toEqual('');
    expect(me.full_name).toEqual('Power My Analytics');
    expect(me.listed_website_url).toEqual('http://www.powermyanalytics.com/');
    expect(me.username).toEqual('showmeroi');
    expect(me.id).toEqual('584623732786601569');
    expect(me.image_small_url.startsWith('https://')).toBeTruthy();
    expect(me.image_small_url.endsWith('.png')).toBeTruthy();
  });
});
