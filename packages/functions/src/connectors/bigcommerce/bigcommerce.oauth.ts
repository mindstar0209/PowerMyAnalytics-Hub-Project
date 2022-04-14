import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {bigCommerceAuthenticationConfig, BigCommerceAuthenticationConfig} from './bigcommerce.config';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';
import {ProviderAccountDocument} from '../base/account.document';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';

export interface BigCommerceAccount extends ProviderAccountDocument {
  timezone: string;
  currency: string;
}

export class BigCommerceOAuthProvider extends ConnectorCredentialsOAuthProvider<BigCommerceAccount, BigCommerceAuthenticationConfig> {
  title = 'BigCommerce';
  color = {base: '#273a8a', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'bigCommerceInstructions',
      displayName: 'Obtain your API Path and Access Token',
      options: [
        {
          label: 'In your site Go To Advanced Settings -> API Accounts -> Create API Account -> Create V2/V3 API Token',
          value: 'https://developer.bigcommerce.com/api-docs/getting-started/authentication/rest-api-authentication'
        },
        {
          label: 'For your API Path - copy the API Path',
          value: ''
        },
        {
          label: 'Generate Access Token Manually - Please set the access to the Information & Settings, Customers, Products, and Orders resources to read-only -> Click Save -> Copy the Access Token',
          value: ''
        }
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'storeId',
      displayName: 'API Path',
      helpText: 'https://api.bigcommerce.com/stores/my_store_hash/v3/'
    },
    {
      type: 'TEXTINPUT',
      name: 'accessToken',
      displayName: 'Access Token',
      helpText: 'Your access token'
    }
  ]);

  constructor() {
    super('bigcommerce', bigCommerceAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('storeId', code.storeId);
    console.info('accessToken', code.accessToken);

    let url;
    try {
      url = new URL(code.storeId);
    } catch (e) {
      console.error(e);
      throw new BadRequestError('Invalid Store Address');
    }

    const token = {
      storeId: url.pathname.split('/')[2],
      access_token: code.accessToken
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  async request(path: string, token: oauth2.Token, type?: string, otherParams: any = {}) {
    const url = 'https://' + this.config.apiUrl + token.storeId + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting BigCommerce', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        'X-Auth-Token': token.access_token,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    if (type === 'orders' && res.status === 204) { // handling with orders pagination - no more data
      return new DataResponse([]);
    }
    const json = await res.json();

    if ('errors' in json) {
      console.error(json);
      if (json.status === 403) {
        throw new AuthorizationError(json.title);
      }
      throw new Error(json.errors);
    }

    // pagination
    const extras = [];
    switch (type) {
      case 'customers':
      case 'inventory':
        const totalPages = Number(json.meta.pagination.total_pages);
        if (otherParams.page < totalPages) {
          extras.push(new PaginationComplexResponse(otherParams.page + 1));
        }
        break;

      case 'orders':
        if (json.length === otherParams.limit) {
          extras.push(new PaginationComplexResponse(otherParams.page + 1));
        }
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    const req = await this.request('/v2/store', token);
    const store = req.data as any;

    return {
      id: store.id,
      name: store.name,
      email: store.admin_email,
      photoURL: null,
      timezone: store.timezone.name,
      currency: store.currency
    };
  }
}


