import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ShopifyAuthenticationConfig, shopifyAuthenticationConfig} from './shopify.config';
import {GraphQLClient} from 'graphql-request';
import {AuthorizationError, BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {ConnectorTwoStepOAuthProvider} from '../base/base.oauth.two-step';
import * as express from 'express';
import * as crypto from 'crypto';

export interface ShopifyAccount extends ProviderAccountDocument {
  currency: string;
  plan_name: string;
  timezone: string;
}

export class ShopifyOAuthProvider extends ConnectorTwoStepOAuthProvider<ShopifyAccount, ShopifyAuthenticationConfig> {
  title = 'Shopify';
  color = {base: '#92B558', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'TEXTINPUT',
      name: 'shop',
      displayName: 'Store address',
      helpText: 'Example: greekmarket.myshopify.com',
    },
  ]);

  constructor() {
    super('shopify', shopifyAuthenticationConfig);
  }

  // https://shopify.dev/apps/auth/oauth/getting-started#step-2-verify-the-installation-request
  verifyInstallationRequest(reqQuery: any) {
    console.log('before query', reqQuery);
    const hmac = reqQuery.hmac;

    const query = {...reqQuery};
    // add App URL query parameters (https://partners.shopify.com/1220088/apps/3220845/edit)
    query.orgRoute = 'providers';
    query.provider = 'shopify';
    delete query.organizationId;
    delete query.hmac;

    console.log('after query', query);

    const keys = Object.keys(query).sort();
    const message = keys.map(key => `${key}=${query[key]}`).join('&');

    console.log('message', message);
    const hash = crypto.createHmac('sha256', this.config.apiSecretKey).update(message).digest('hex');

    if (hash !== hmac) {
      throw new AuthorizationError();
    }
  }

  extractShopId(shop: string) {
    let shopId = shop.split('.')[0];
    if (shopId.startsWith('https://')) {
      // remove https:// from shop id #1819
      shopId = shopId.split('https://')[1];
    }

    return shopId;
  }

  async getAuthorizeURL(req: express.Request, res: express.Response): Promise<string> {
    if ('hmac' in req.query) {
      this.verifyInstallationRequest(req.query);
    }

    const url = await super.getAuthorizeURL(req, res);

    const shop = req.query.shop as string;
    if (!shop) {
      throw new BadRequestError('Missing store address');
    }

    return url.replace('shop_id', this.extractShopId(shop));
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    const shopId = this.extractShopId(extra.query.shop);

    const body = {
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
    };

    const res = await fetch(this.config.tokenHost.replace('shop_id', shopId) + this.config.tokenPath, {
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      method: 'POST',
    });

    const token: oauth2.Token = await res.json();
    token.shop_id = shopId;

    token.scopes = token.scope.split(',');
    delete token.scope;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, otherParams: any = {}) {
    const url = 'https://' + token.shop_id + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Shopify', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        // new users use our public app with access_token, old users use their private app with admin_api_password
        'x-shopify-access-token': token.access_token || token.admin_api_password,
      },
    });

    const json = await res.json();

    if ('errors' in json) {
      console.error(json);
      if (json.errors.indexOf('Invalid API key') > -1) {
        throw new AuthorizationError(json.errors);
      }
      throw new Error(json.errors);
    }

    return json;
  }

  async requestReport(token: oauth2.Token, query: string): Promise<any> {
    console.info('Request Shopify report', token, query);
    const graphQLClient = new GraphQLClient(`https://${token.shop_id}.myshopify.com/admin/api/2022-01/graphql.json`, {
      headers: {
        'x-shopify-access-token': token.access_token || token.admin_api_password,
      },
    });

    try {
      return await graphQLClient.request(query);
    } catch (e) {
      console.error(e);
      if (e.response.errors === 'Unavailable Shop') {
        // 402 Payment Required
        throw new UnrecoverableError(e.response.errors);
      }
      if (e.response.errors && e.response.errors.indexOf('Invalid API key') > -1) {
        throw new AuthorizationError(e.response.errors);
      }
      throw new Error(JSON.stringify(e));
    }
  }

  // https://shopify.dev/api/admin-rest/2022-07/resources/shop
  async account(token: oauth2.Token) {
    const req = await this.request('.myshopify.com/admin/api/2022-07/shop.json', token);
    const res = req.shop;

    return {
      id: res.id,
      name: res.name,
      email: res.email,
      photoURL: null,
      currency: res.currency,
      plan_name: res.plan_name,
      timezone: res.iana_timezone,
    };
  }
}
