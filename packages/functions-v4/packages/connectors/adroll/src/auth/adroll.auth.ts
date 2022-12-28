import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AdRollAccount} from '../adroll.account';
import {AdRollAPIClient} from '../api/adroll.api';

export class AdRollAuth extends UserGrantAuth<AdRollAccount> {
  /***
   * Authentication App: https://developers.nextroll.com/my-apps
   * Admin Users: morgan.jones@powermyanalytics.com
   * Can emulate redirect: No, app can only set up 1 redirect
   */

  constructor() {
    super('adroll', {
      clientId: 'HdXmiY8Ata0JVF2YGAjuL731KqpHv6E0',
      clientSecret: process.env.ADROLL_CLIENT_SECRET!,
      tokenHost: 'https://services.adroll.com/auth/',
      tokenPath: 'token',
      authorizationPath: 'authorize',
      authScope: 'all',
    });
  }

  static getClient(account: Partial<AdRollAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AdRollAPIClient(account as AdRollAccount);
  }

  async account(token: Token) {
    const client = AdRollAuth.getClient({token});
    const organization = await client.getOrganization();
    return {
      id: organization.eid,
      name: organization.name,
      email: null,
      photoURL: null,
    };
  }
}
