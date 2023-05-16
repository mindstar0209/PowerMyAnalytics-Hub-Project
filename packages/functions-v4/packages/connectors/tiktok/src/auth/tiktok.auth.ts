import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TikTokAccount} from '../tiktok.account';
import {TikTokAPIClient} from '../api/tiktok.api';

export class TikTokAuth extends UserGrantAuth<TikTokAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('tiktok', {
      clientId: '1665910255785989',
      clientSecret: process.env.TIKTOK_CLIENT_SECRET!,
      tokenHost: 'https://business-api.tiktok.com/',
      tokenPath: 'open_api/v1.3/oauth2/access_token/',
      authorizationHost: 'https://ads.tiktok.com/',
      authorizationPath: 'marketing_api/auth',
      authScope: '[1,2,3,4]',
      apiUrl: 'https://business-api.tiktok.com/open_api/v1.3/',
    });
  }

  static getClient(account: Partial<TikTokAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TikTokAPIClient(account as TikTokAccount);
  }

  async account(token: Token) {
    const client = TikTokAuth.getClient({token});
    // TODO fix account method if needed
    // https://ads.tiktok.com/marketing_api/docs?id=1739665513181185
    const accountReq = await this.request('user/info/', token, 'profile');
    const account = accountReq.data;
    return {
      id: account.core_user_id,
      name: account.display_name,
      email: account.email,
      photoURL: null,
    };
  }
}
