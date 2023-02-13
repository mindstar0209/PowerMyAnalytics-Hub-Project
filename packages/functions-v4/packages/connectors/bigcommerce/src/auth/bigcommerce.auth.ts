import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {BigCommerceAccount} from '../bigcommerce.account';
import {BigCommerceAPIClient} from '../api/bigcommerce.api';

export class BigCommerceAuth extends ClientCredentialsAuth<BigCommerceAccount> {
  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('bigcommerce', {tokenHost: 'https://host', tokenPath: '-', apiUrl: 'api.bigcommerce.com/stores/'});
  }

  static getClient(account: Partial<BigCommerceAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new BigCommerceAPIClient(account as BigCommerceAccount);
  }

  async account(token: Token) {
    const client = BigCommerceAuth.getClient({token});
    // TODO fix account method if needed
    const req = await this.request('/v2/store', token);
    const store = req.data;
    return {
      id: store.id,
      name: store.name,
      email: store.admin_email,
      photoURL: null,
      timezone: store.timezone.name,
      currency: store.currency,
    };
  }
}
