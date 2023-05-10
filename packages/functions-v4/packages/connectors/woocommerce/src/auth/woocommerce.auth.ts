import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {WooCommerceAccount} from '../woocommerce.account';
import {WooCommerceAPIClient} from '../api/woocommerce.api';

export class WooCommerceAuth extends ClientCredentialsAuth<WooCommerceAccount> {
  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('woocommerce', {tokenHost: 'https://host', tokenPath: '-', apiUrl: '/wp-json/wc/v3/'});
  }

  static getClient(account: Partial<WooCommerceAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new WooCommerceAPIClient(account as WooCommerceAccount);
  }

  async account(token: Token) {
    const client = WooCommerceAuth.getClient({token});
    // TODO fix account method if needed
    // ask for dummy report to validate keys
    await this.request('settings', token);
    return {
      id: token.siteAddress,
      name: token.siteAddress,
      email: null,
      photoURL: null,
    };
  }
}
