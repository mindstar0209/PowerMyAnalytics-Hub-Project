import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TwitterAccount} from '../twitter.account';
import {TwitterAPIClient} from '../api/twitter.api';

export class TwitterAuth extends UserGrantAuth<TwitterAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('twitter', {
      clientId: 'mLK2tcIAlRN6KyFloqMdPxuhm',
      clientSecret: process.env.TWITTER_CLIENT_SECRET!,
      tokenHost: 'https://api.twitter.com/oauth/',
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
      apiUrl: 'https://twitter.com/',
      reqPath: 'request_token',
    });
  }

  static getClient(account: Partial<TwitterAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TwitterAPIClient(account as TwitterAccount);
  }

  async account(token: Token) {
    const client = TwitterAuth.getClient({token});
    // TODO fix account method if needed
    const accountReq = await this.request('account/verify_credentials', token, 'regularAPI', {include_email: true});
    const account = accountReq.data;
    return {
      id: account.id_str,
      name: account.name,
      email: account.email,
      photoURL: account.profile_image_url_https,
    };
  }
}
