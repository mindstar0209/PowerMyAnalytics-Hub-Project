import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AdRollAccount} from '../adroll.account';
import {AdRollAPIClient} from '../api/adroll.api';

export class AdRollAuth extends UserGrantAuth<AdRollAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('adroll', {
      clientId: 'HdXmiY8Ata0JVF2YGAjuL731KqpHv6E0',
      clientSecret: process.env.ADROLL_CLIENT_SECRET!,
      tokenHost: 'https://services.adroll.com/auth/',
      tokenPath: 'token',
      authorizationPath: 'authorize',
      authScope: 'all',
      apiUrl: 'https://services.adroll.com/api/v1/',
      graphQLUrl: 'https://services.adroll.com/reporting/api/v1/query',
    });
  }

  static getClient(account: Partial<AdRollAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AdRollAPIClient(account as AdRollAccount);
  }

  async account(token: Token) {
    // TODO fix account method if needed
    const req = await this.request('organization/get', token);
    const res = req.data;
    return {
      id: res.eid,
      name: res.name,
      email: null,
      photoURL: null,
    };
  }
}
