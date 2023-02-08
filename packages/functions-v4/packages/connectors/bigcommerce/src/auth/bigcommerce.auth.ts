import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {BigCommerceAccount} from '../bigcommerce.account';
import {BigCommerceAPIClient} from '../api/bigcommerce.api';
import {ConfigItem} from '@pma/shared/types/connector';

const bigCommerceCredentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'bigCommerceInstructions',
    displayName: 'Obtain your API Path and Access Token',
    options: [
      {
        label: 'Follow the instructions in this article to connect.',
        value: 'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-bigcommerce',
      },
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'storeId',
    displayName: 'API Path',
    helpText: 'https://api.bigcommerce.com/stores/my_store_hash/v3/',
  },
  {
    type: 'TEXTINPUT',
    name: 'accessToken',
    displayName: 'Access Token',
    helpText: 'Your access token',
  },
];

export class BigCommerceAuth extends ClientCredentialsAuth<BigCommerceAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, bigCommerceCredentialFields);

  constructor() {
    super('bigcommerce', {tokenHost: 'https://host', tokenPath: '-'});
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
    const req = await client.me();
    // const req = await this.request('/v2/store', token);
    console.log('request returned from me =>', req);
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
