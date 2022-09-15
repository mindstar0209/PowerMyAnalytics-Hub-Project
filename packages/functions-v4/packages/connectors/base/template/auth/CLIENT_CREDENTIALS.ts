import {ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';

export class __PROVIDER_NAME__Auth extends ClientCredentialsAuth<__PROVIDER_NAME__Account> {
  constructor() {
    super('__PROVIDER_TYPE__', __PROVIDER_AUTH_CONFIG__);
  }

  async account(token: Token) {
  // TODO fix account method if needed
    __PROVIDER_AUTH_ACCOUNT_FUNCTION__
  }
}