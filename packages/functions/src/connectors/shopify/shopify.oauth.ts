import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ShopifyAuthenticationConfig, shopifyAuthenticationConfig, shopifyScopes} from './shopify.config';
import {GraphQLClient} from 'graphql-request';
import {AuthorizationError, UnrecoverableError} from '../../utils/errors/errors';

// export type ShopifyAccount = ProviderAccountDocument;
export interface ShopifyAccount extends ProviderAccountDocument {
  currency: string;
  plan_name: string;
  timezone: string;
}

export class ShopifyOAuthProvider extends ConnectorCredentialsOAuthProvider<ShopifyAccount, ShopifyAuthenticationConfig> {
  title = 'Shopify';
  color = {base: '#92B558', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'shopifyInstructions',
      displayName: 'Obtain your Admin API Password',
      options: [
        {label: 'Go To Shopify admin Apps', value: 'https://www.shopify.com/admin/apps'},
        {label: 'Click on \'Manage private apps\'.', value: ''},
        {label: 'Create a new private app.', value: ''},
        {label: 'You\'ll see your API key and password in the Admin API section.', value: ''},
        {
          label: 'Edit ADMIN API PERMISSIONS. Go to \'Review disabled Admin API permissions\', Grant Read Access for read_products, read_orders, read_customers and read_inventory',
          value: ''
        },
        {label: 'Use your Store address and Admin API Password as an input.', value: ''},
        {
          label: 'How To Connect Shopify Manual',
          value: 'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-shopify'
        }
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'shop_id',
      displayName: 'Store address',
      helpText: 'greekmarket.myshopify.com'
    }, {
      type: 'TEXTINPUT',
      name: 'admin_api_password',
      displayName: 'Admin API Password',
      helpText: 'Your Admin API Password'
    }
  ]);

  constructor() {
    super('shopify', shopifyAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    let shopId = code.shop_id.split('.')[0];
    if (shopId.startsWith('https://')) { // remove https:// from shop id #1819
      shopId = shopId.split('https://')[1];
    }

    const token: any = {
      shop_id: shopId,
      admin_api_password: code.admin_api_password
    };

    // check if the client defined proper permissions
    const scopesReq = await this.request('.myshopify.com/admin/oauth/access_scopes.json', token);
    const scopes = new Set(scopesReq.access_scopes.map((s: any) => s.handle));

    const missingScopes: string[] = [];
    shopifyScopes.forEach(s => {
      if (!scopes.has(s)) {
        missingScopes.push(s);
      }
    });

    if (missingScopes.length > 0) {
      throw new Error(`Please edit app permissions. Scopes required: ${missingScopes.join(',')}`);
    }

    token.scopes = [...scopes]; // store user scopes
    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, otherParams: any = {}) {
    const url = 'https://' + token.shop_id + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Shopify', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        'x-shopify-access-token': token.admin_api_password
      }
    });

    const json = await res.json();

    if ('errors' in json) {
      console.error(json);
      throw new Error(json.errors);
    }

    return json;
  }

  async requestReport(token: oauth2.Token, query: string): Promise<any> {
    console.info('Request Shopify report', token, query);
    const graphQLClient = new GraphQLClient(`https://${token.shop_id}.myshopify.com/admin/api/2021-01/graphql.json`, {
      headers: {
        'x-shopify-access-token': token.admin_api_password,
      },
    });

    try {
      return await graphQLClient.request(query);
    } catch (e) {
      if (e.response.errors === 'Unavailable Shop') { // 402 Payment Required
        throw new UnrecoverableError(e.response.errors);
      }
      if (e.response.errors.indexOf('Invalid API key') > -1) {
        throw new AuthorizationError(e.response.errors);
      }
      throw new Error(e);
    }
  }

  async account(token: oauth2.Token) {
    const req = await this.request('.myshopify.com/admin/api/2021-01/shop.json', token);
    const res = req.shop;

    return {
      id: res.id,
      name: res.name,
      email: res.email,
      photoURL: null,
      currency: res.currency,
      plan_name: res.plan_name,
      timezone: res.iana_timezone
    };
  }
}
