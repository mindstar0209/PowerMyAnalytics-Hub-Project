import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';

export class __PROVIDER_NAME__Auth extends UserGrantAuth<__PROVIDER_NAME__Account> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('__PROVIDER_TYPE__', __PROVIDER_AUTH_CONFIG__);
  }

  async account(token: Token) {
  // TODO fix account method if needed
    __PROVIDER_AUTH_ACCOUNT_FUNCTION__
  }
}