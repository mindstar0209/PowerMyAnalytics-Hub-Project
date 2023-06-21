import {AuthDetails, defaultCredentialsFields} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';
import {__PROVIDER_NAME__APIClient} from '../api/__PROVIDER_TYPE__.api';
import {GrantOrCredentialsAuth} from '../../src/auth/grant-or-credentials.auth';

export class __PROVIDER_NAME__Auth extends GrantOrCredentialsAuth<__PROVIDER_NAME__Account> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat(__CREDENTIALS_INFO__)
  );

  constructor() {
    super('__PROVIDER_TYPE__', __PROVIDER_AUTH_CONFIG__);
  }

  static getClient(account: Partial<__PROVIDER_NAME__Account>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new __PROVIDER_NAME__APIClient(account as __PROVIDER_NAME__Account);
  }

  async account(token: Token) {
    const client = __PROVIDER_NAME__Auth.getClient({token});
    // TODO fix account method if needed
    __PROVIDER_AUTH_ACCOUNT_FUNCTION__;
  }
}
