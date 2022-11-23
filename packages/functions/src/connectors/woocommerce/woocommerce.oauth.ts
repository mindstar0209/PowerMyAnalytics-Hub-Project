import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {woocommerceAuthenticationConfig, WooCommerceAuthenticationConfig} from './woocommerce.config';
import {AuthorizationError, BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import * as https from 'https';

export type WooCommerceAccount = ProviderAccountDocument;

export class WooCommerceOAuthProvider extends ConnectorCredentialsOAuthProvider<
  WooCommerceAccount,
  WooCommerceAuthenticationConfig
> {
  title = 'WooCommerce';
  color = {base: '#7F54B3', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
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
  ]);

  constructor() {
    super('woocommerce', woocommerceAuthenticationConfig);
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
      throw new BadRequestError('Invalid Site Address');
    }

    if (url.protocol === 'http:') {
      throw new BadRequestError('The connector support only secure (https) WooCommerce sites');
    }

    const token = {
      siteAddress: url.pathname === '/' ? url.host : url.host + url.pathname,
      consumerKey: code.consumerKey,
      consumerSecret: code.consumerSecret,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, otherParams: any = {}) {
    const urlParams = {
      consumer_key: token.consumerKey,
      consumer_secret: token.consumerSecret,
      ...otherParams,
    };
    const url = 'https://' + token.siteAddress + this.config.apiUrl + path + '?' + new URLSearchParams(urlParams);

    console.info('requesting WooCommerce', url, token, otherParams);

    const agent = new https.Agent({rejectUnauthorized: false});

    let res;
    try {
      res = await fetch(url, {agent});
    } catch (e) {
      console.error(e);
      throw new Error(e.message);
    }

    let text = await res.text();
    let json;

    try {
      const startIndex = text.indexOf('[{');
      text = text.substr(startIndex !== -1 ? startIndex : 0); // remove html/xml/php code that come before the actual results array
      json = JSON.parse(text);
    } catch (e) {
      let error = text;
      const regex = new RegExp('<h1>(.*?)</h1>');
      const match = regex.exec(text.toLowerCase());
      if (match) {
        error = match[1];
      }
      console.error(text);

      if (error.includes('406 security incident detected')) {
        throw new AuthorizationError('406: Please contact WooCommerce support for further assistance');
      }
      throw new Error(error);
    }

    if (json.length === 0 && Number(res.headers.get('x-wp-total'))) {
      throw new UnrecoverableError(
        'It look like that your site uses an IP blocker, and because of it we cannot fetch your data.\n' +
          'Please check for IP blockers in your site and remove them.'
      );
    }

    if (!res.ok) {
      const status = json.data.status;
      const message = `${status} - ${json.message}`;
      if (json.data) {
        if (status === 401) {
          throw new AuthorizationError(message);
        }
        if (status === 403 && json.code === 'woocommerce_rest_cannot_view') {
          // we don't know for sure it's solve the error #1638
          throw new AuthorizationError(
            'Insufficient permissions for the user. Please try to recreate the API keys for user with Shop Manager role'
          );
        }
      }
      console.error(json);
      throw new Error(message);
    }

    // pagination
    const extras = [];
    const totalPages = Number(res.headers.get('x-wp-totalpages'));
    if (otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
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
