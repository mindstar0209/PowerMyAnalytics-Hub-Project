import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {CartStackAccount} from '../cartstack.account';
import {CartStackAPIClient} from '../api/cartstack.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';

const cartstackCradentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'cartstackInstructions',
    displayName: 'Obtain your encrypted Site ID and API Key',
    options: [
      {label: 'Go To account setup page', value: 'https://admin.cartstack.com/setup'},
      {label: 'Click on the "Site ID / API Key" button on the right sidebar of the settings page.', value: ''},
      {label: 'From here you can copy the Site ID and generate a new API key.', value: ''},
      {label: 'Use them as an input.', value: ''},
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'siteId',
    displayName: 'Site ID',
    helpText: 'Your Site ID',
  },
  {
    type: 'TEXTINPUT',
    name: 'apiKey',
    displayName: 'API Key',
    helpText: 'Your API Key',
  },
];

export class CartStackAuth extends ClientCredentialsAuth<CartStackAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, cartstackCradentialFields);

  constructor() {
    super('cartstack', {tokenHost: 'https://host', tokenPath: '-'});
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('siteId', code.siteId);
    console.info('apiKey', code.apiKey);

    const token = {
      site_id: code.siteId,
      api_key: code.apiKey,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<CartStackAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new CartStackAPIClient(account as CartStackAccount);
  }

  async account(token: Token) {
    const client = CartStackAuth.getClient({token});

    const req = await client.me();
    const res = req.data;

    return {
      id: token.site_id,
      name: res.site.URL,
      email: null,
      photoURL: null,
    };
  }
}
