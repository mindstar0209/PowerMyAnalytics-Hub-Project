import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {ShopifyAccount} from '../shopify.account';
import {ShopifyAPIClient} from '../api/shopify.api';
import {ConfigItem} from '@pma/shared/types/connector';
import crypto from 'crypto';
import * as express from 'express';
import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import * as httpErrors from 'http-errors';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';

const shopifyCredentialsFields: ConfigItem[] = [
  {
    type: 'TEXTINPUT',
    name: 'shop',
    displayName: 'Store address',
    helpText: 'Example: greekmarket.myshopify.com',
  },
];

export class ShopifyAuth extends TwoStepAuth<ShopifyAccount> {
  /***
   * Authentication App: https://partners.shopify.com/1220088/apps/3220845
   * Admin Users: morgan.jones@powermyanalytics.com
   * Can emulate redirect: Yes
   */

  authDetails: AuthDetails = new AuthDetails(this.type, shopifyCredentialsFields);

  constructor() {
    super('shopify', {
      clientId: 'c81eb35c53d80d8d2979df83c82f69f2',
      clientSecret: process.env.SHOPIFY_CLIENT_SECRET!,
      tokenHost: 'https://shop_id.myshopify.com/admin/oauth/',
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
      authScope: 'read_orders,read_all_orders,read_products,read_customers,read_inventory',
    });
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
    const hash = crypto.createHmac('sha256', this.config.clientSecret).update(message).digest('hex');

    if (hash !== hmac) {
      throw new httpErrors.Unauthorized();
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

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response): Promise<string> {
    if ('hmac' in req.query) {
      this.verifyInstallationRequest(req.query);
    }

    const url = await super.authorizeURL(organizationId, req, res);

    const shop = req.query.shop as string;
    if (!shop) {
      throw new httpErrors.BadRequest('Missing store address');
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

  static getClient(account: Partial<ShopifyAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new ShopifyAPIClient(account as ShopifyAccount);
  }

  async account(token: Token) {
    const client = ShopifyAuth.getClient({token});
    const shop = await client.shop();

    return {
      id: String(shop.id),
      name: shop.name,
      email: shop.email,
      photoURL: null,
      currency: shop.currency,
      plan_name: shop.plan_name,
      timezone: shop.iana_timezone,
    };
  }
}
