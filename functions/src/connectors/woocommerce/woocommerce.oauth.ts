import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {
  woocommerceAuthenticationConfig,

  WooCommerceAuthenticationConfig
} from './woocommerce.config';
import {AuthorizationError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';

export type WooCommerceAccount = ProviderAccountDocument;

export class WooCommerceOAuthProvider extends ConnectorCredentialsOAuthProvider<WooCommerceAccount, WooCommerceAuthenticationConfig> {
  title = 'WooCommerce (Beta)';
  color = {base: '#7F54B3', contrast: 'white'};

  credentialsFields: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'woocommerceInstructions',
      displayName: 'Obtain your Site Address and API Keys',
      options: [
        {label: 'In your site Go To WooCommerce -> Settings -> Advanced -> REST API -> Add key', value: ''},
        {label: 'Generate API Key (Consumer Key and Consumer Secret)', value: ''},
        {label: 'Find your Site Address in your site Settings', value: ''},
        {label: 'Use them as an input.', value: ''}
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'siteAddress',
      displayName: 'Site Address',
      helpText: 'https://my_site_name.com'
    }, {
      type: 'TEXTINPUT',
      name: 'consumerKey',
      displayName: 'Consumer Key',
      helpText: 'Your Consumer Key'
    }, {
      type: 'TEXTINPUT',
      name: 'consumerSecret',
      displayName: 'Consumer Secret',
      helpText: 'Your Consumer Secret'
    }
  ];

  constructor() {
    super('woocommerce', woocommerceAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('siteAddress', code.siteAddress);
    console.info('consumerKey', code.consumerKey);
    console.info('consumerSecret', code.consumerSecret);

    const token = {
      siteAddress: code.siteAddress,
      consumerKey: code.consumerKey,
      consumerSecret: code.consumerSecret
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, other_params: any = {}) {
    const urlParams = {
      consumer_key: token.consumerKey,
      consumer_secret: token.consumerSecret,
      ...other_params
    };
    const url = token.siteAddress + this.config.apiUrl + path + '?' + new URLSearchParams(urlParams);

    console.info('requesting WooCommerce', url, token, other_params);

    const res = await fetch(url);

    const json = await res.json();

    if (!res.ok) {
      const message = json.code + ' - ' + json.message;
      if (json.data && json.data.status === 401) {
        throw new AuthorizationError(message);
      }
      console.error(json);
      throw new Error(message);
    }

    // pagination
    const extras = [];
    const totalPages = Number(res.headers.get('x-wp-totalpages'));
    console.log('totalPages', totalPages);
    if (other_params.page === 1 && totalPages > 1) {
      for (let i = 2; i <= totalPages; i++) {
        extras.push(new PaginationComplexResponse(i));
      }
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    // ask for dummy report to validate keys
    await this.request('settings', token);

    return {
      id: token.siteAddress.split('https://')[1],
      name: token.siteAddress.split('https://')[1],
      email: null,
      photoURL: null
    };
  }
}
