import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {WoocommerceAccount} from '../woocommerce.account';
import {WoocommerceAPIClient} from '../api/woocommerce.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import * as httpErrors from 'http-errors';

const woocommerceCredentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'woocommerceInstructions',
    displayName: 'Obtain your Site Address and API Keys',
    options: [
      {label: 'Find your Site Address in your site Settings', value: ''},
      {label: 'Your Site Address must be secure (https) in order to use this connector.', value: ''},
      {label: 'In your WP site Go To WooCommerce -> Settings -> Advanced -> REST API -> Add key', value: ''},
      {label: 'Generate API Keys (Consumer Key and Consumer Secret)', value: ''},
      {
        label: 'Generate API Keys Manual',
        value: 'https://woocommerce.github.io/woocommerce-rest-api-docs/#rest-api-keys',
      },
      {label: 'Use them as an input', value: ''},
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'siteAddress',
    displayName: 'Site Address',
    helpText: 'https://my_site_name.com',
  },
  {
    type: 'TEXTINPUT',
    name: 'consumerKey',
    displayName: 'Consumer Key',
    helpText: 'Your Consumer Key',
  },
  {
    type: 'TEXTINPUT',
    name: 'consumerSecret',
    displayName: 'Consumer Secret',
    helpText: 'Your Consumer Secret',
  },
];

export class WoocommerceAuth extends ClientCredentialsAuth<WoocommerceAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, woocommerceCredentialFields);

  constructor() {
    super('woocommerce', {tokenHost: 'https://host', tokenPath: '-'});
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('siteAddress', code.siteAddress);
    console.info('consumerKey', code.consumerKey);
    console.info('consumerSecret', code.consumerSecret);

    let url;
    try {
      url = new URL(code.siteAddress);
    } catch (e) {
      console.error(e);
      throw new httpErrors.BadRequest('Invalid Site Address');
    }

    if (url.protocol === 'http:') {
      throw new httpErrors.HTTPVersionNotSupported('The connector support only secure (https) WooCommerce sites');
    }

    const token = {
      siteAddress: url.pathname === '/' ? url.host : url.host + url.pathname,
      consumerKey: code.consumerKey,
      consumerSecret: code.consumerSecret,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<WoocommerceAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new WoocommerceAPIClient(account as WoocommerceAccount);
  }

  async account(token: Token) {
    const client = WoocommerceAuth.getClient({token});
    // TODO fix account method if needed
    // ask for dummy report to validate keys
    // await this.request('settings', token);
    const user = await client.user();
    return {
      id: user.token.siteAddress,
      name: user.token.siteAddress,
      email: null,
      photoURL: null,
    };
  }
}
