import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {BigCommerceAccount} from '../bigcommerce.account';
import {BigCommerceAPIClient} from '../api/bigcommerce.api';
import {ConfigItem} from '@pma/shared/types/connector';
import * as httpErrors from 'http-errors';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';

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

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('storeId', code.storeId);
    console.info('accessToken', code.accessToken);

    let url;
    try {
      url = new URL(code.storeId);
    } catch (e) {
      console.error(e);
      throw new httpErrors.BadRequest('Invalid Store Address');
    }

    const token = {
      storeId: url.pathname.split('/')[2],
      access_token: code.accessToken,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<BigCommerceAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new BigCommerceAPIClient(account as BigCommerceAccount);
  }

  async account(token: Token) {
    const client = BigCommerceAuth.getClient({token});

    let store;
    try {
      store = await client.store();
    } catch (e) {
      console.error(e);
      throw new httpErrors.Unauthorized('Invalid Store Info');
    }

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
