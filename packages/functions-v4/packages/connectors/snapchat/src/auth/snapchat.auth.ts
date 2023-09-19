import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {SnapchatAccount} from '../snapchat.account';
import {SnapchatAPIClient} from '../api/snapchat.api';

export class SnapchatAuth extends UserGrantAuth<SnapchatAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('snapchat', {
      clientId: 'e014a2b6-173a-4a14-9041-ec1095f8a3f0',
      clientSecret: process.env.SNAPCHAT_CLIENT_SECRET!,
      tokenHost: 'https://accounts.snapchat.com/login/oauth2/',
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
      authScope: 'snapchat-marketing-api',
      apiUrl: 'https://adsapi.snapchat.com/v1/',
    });
  }

  static getClient(account: Partial<SnapchatAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new SnapchatAPIClient(account as SnapchatAccount);
  }

  async account(token: Token) {
    const client = SnapchatAuth.getClient({token});
    // TODO fix account method if needed
    const accountReq = await this.request('me', token, 'profile');
    const account = accountReq.data.me;
    return {
      id: account.id,
      organization_id: account.organization_id,
      name: account.display_name,
      email: account.email,
      photoURL: null,
    };
  }
}
