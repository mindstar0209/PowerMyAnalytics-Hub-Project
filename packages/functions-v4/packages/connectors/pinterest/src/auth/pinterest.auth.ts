import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {PinterestAccount} from '../pinterest.account';
import {PinterestAPIClient} from '../api/pinterest.api';

export class PinterestAuth extends UserGrantAuth<PinterestAccount> {
  /***
   * Authentication App: https://developers.pinterest.com/apps/1451068/
   * Admin Users: contactus@powermyanalytics.com
   * Can emulate redirect: No
   */
  constructor() {
    super('pinterest', {
      clientId: '1451068',
      clientSecret: process.env.PINTEREST_CLIENT_SECRET!,
      tokenHost: 'https://api.pinterest.com/',
      tokenPath: 'v3/oauth/access_token/',
      authorizationHost: 'https://www.pinterest.com/',
      authorizationPath: 'oauth',
      authScope:
        'read_boards,read_pins,read_user_followers,read_users,read_advertisers,read_campaigns,read_pin_promotions',
    });
  }

  static getClient(account: Partial<PinterestAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new PinterestAPIClient(account as PinterestAccount);
  }

  async account(token: Token) {
    const client = PinterestAuth.getClient({token});
    const me = await client.me();
    return {
      id: me.id,
      email: null,
      photoURL: me.image_small_url,
      ...me,
      name: me.full_name, // name might exist in "me", so this is last to override
    };
  }
}
