import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {QuoraAccount} from '../quora.account';
import {QuoraAPIClient} from '../api/quora.api';

export class QuoraAuth extends UserGrantAuth<QuoraAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('quora', {
      clientId: '67e8099fd5d0422289da695ba23ba001',
      clientSecret: process.env.QUORA_CLIENT_SECRET!,
      tokenHost: 'https://www.quora.com/_/oauth/',
      tokenPath: 'token',
      authorizationPath: 'authorize',
      authScope: 'ads_read',
      apiUrl: 'https://api.quora.com/ads/v0/',
    });
  }

  static getClient(account: Partial<QuoraAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new QuoraAPIClient(account as QuoraAccount);
  }

  async account(token: Token) {
    const client = QuoraAuth.getClient({token});
    // TODO fix account method if needed
    const accountReq = await this.request('me', token, 'profile');
    const account = accountReq.data.data;
    return {
      id: account.id,
      name: account.publicName,
      email: null,
      photoURL: null,
    };
  }
}
