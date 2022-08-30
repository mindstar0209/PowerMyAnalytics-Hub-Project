import {ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {CriteoAccount} from '../criteo.account';

export class CriteoAuth extends ClientCredentialsAuth<CriteoAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('criteo', {
      tokenHost: 'https://api.criteo.com/',
      tokenPath: 'oauth2/token',
      // apiUrl: 'https://api.criteo.com/',
    });
  }

  async account(token: Token) {
    // TODO fix account method if needed
    // will create separate account for each currency that the client want to report on
    const currency = token.credentials.currency;
    return {
      id: `${token.credentials.clientId}_${currency}`,
      name: `${token.credentials.name} (${currency})`,
      email: null,
      photoURL: null,
      currency,
    };
  }
}
