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
import {TempService} from '@pma-functions/core/src/services/temp/temp.service';
import {accountsService} from '@pma-functions/core/src/services';
import {functionsURL} from '@pma-functions/core/src/constants';
import * as core from 'express-serve-static-core';
import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';
import cookieParser from 'cookie-parser';
import {RequestHandler} from 'express';

const shopifyDefaultOrganizationId = '8oSVQFHbqjYU4rLALDAz';

// https://shopify.dev/apps/auth/oauth/getting-started#step-2-verify-the-installation-request
const verifyInstallationRequest = (reqQuery: any) => {
  console.log('query', reqQuery);

  const hmac = reqQuery.hmac;

  const query = {...reqQuery};
  delete query.hmac;

  const keys = Object.keys(query).sort();
  const message = keys.map(key => `${key}=${query[key]}`).join('&');

  console.log('message', message);
  const hash = crypto.createHmac('sha256', process.env.SHOPIFY_API_SECRET_KEY!).update(message).digest('hex');

  if (hash !== hmac) {
    throw new httpErrors.Unauthorized();
  }
};

// https://shopify.dev/apps/auth/oauth/getting-started#step-2-verify-the-installation-request
const shopifyAuthMiddleware: RequestHandler = async (req, res, next) => {
  verifyInstallationRequest(req.query);

  next();
};

const shopifyCredentialsFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'shopifyInstructions',
    displayName: 'Obtain your store address',
    options: [
      {
        label: 'Follow the instructions in this article to connect.',
        value: 'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-shopify',
      },
    ],
  },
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
      tokenHost: 'https://shop_id.myshopify.com/admin/oauth/', // replace shop_id with the client value during authorization process
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
      authScope: 'read_orders,read_all_orders,read_products,read_customers,read_inventory',
    });
  }

  extractShopId(shop: string) {
    let shopId = shop.split('.')[0];

    // remove https:// from shop id #1819
    const prefixes = ['https://', 'http://'];
    for (const prefix of prefixes) {
      if (shopId.startsWith(prefix)) {
        shopId = shopId.split(prefix)[1];
      }
    }

    // https://shopify.dev/apps/auth/oauth/getting-started#security-checks
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*/.test(shopId)) {
      throw new httpErrors.BadRequest('Invalid store address');
    }

    return shopId;
  }

  async shopifyRedirect(req: express.Request, res: express.Response): Promise<express.Response | void> {
    // Unlike any other connector, Shopify wants to start authentication from their UI
    // Instead of user's organizationId, we use the shopify default organizationId
    const redirectUri = await this.authorizeURL(shopifyDefaultOrganizationId, req, res);

    console.info('redirectUri', redirectUri);

    res.redirect(redirectUri);
  }

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response): Promise<string> {
    const url = await super.authorizeURL(organizationId, req, res);

    const shop = req.query.shop as string;
    if (!shop) {
      throw new httpErrors.BadRequest('Missing store address');
    }

    return url.replace('shop_id', this.extractShopId(shop));
  }

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    const organizationId = req.query.organizationId as string;
    if (organizationId) {
      console.log('Extract account from temp service', organizationId, req.query.state);

      // when redirect to token endpoint
      const temp = await TempService.get(req.query.state as string);

      if (temp.exists) {
        const {accountId} = temp.data() as any;
        await accountsService.addOrganization(accountId, organizationId);
        await accountsService.removeOrganization(accountId, shopifyDefaultOrganizationId);
        await super.tokenRequestResponse(req, res);
      } else {
        throw new httpErrors.BadRequest('Malformed request, please try authentication again');
      }
    } else {
      // regular token request
      // https://shopify.dev/apps/auth/oauth/getting-started#security-checks
      if ('hmac' in req.query) {
        verifyInstallationRequest(req.query);
      }

      await super.tokenRequest(req, res);
    }
  }

  protected async tokenRequestResponse(req: express.Request, res: express.Response) {
    // install start from the hub
    if (req.query.organizationId !== shopifyDefaultOrganizationId) {
      await super.tokenRequestResponse(req, res);
    }

    // install start from the shopify UI
    const state = req.query.state as string;
    await TempService.set(state, {accountId: req.query.accountId});

    const params = new URLSearchParams({
      orgRoute: 'providers',
      provider: 'shopify',
      state,
      scope: 'shopify',
      redirect_uri: `${functionsURL}connectors-shopify-token`, // redirect again to the token endpoint with the state that store the accountId in the TempService
    });
    const hubRedirectUrl = `https://hub.powermyanalytics.com/organizations/?${params.toString()}`;

    res.redirect(hubRedirectUrl);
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

    // https://shopify.dev/apps/auth/oauth/getting-started#confirm-the-requested-scopes
    const requiredScopes = (this.config.authScope as string).split(',');
    if (requiredScopes.some(scope => !token.scopes.includes(scope))) {
      throw new httpErrors.BadRequest('Missing required scopes');
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  exportEndpoints(app: core.Express) {
    super.exportEndpoints(app);

    // TODO before retiring v3 authentication, we need to update the shopify app with this new path
    app.get(
      '/shopifyRedirect',
      [shopifyAuthMiddleware, pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.type), cookieParser()],
      this.shopifyRedirect.bind(this)
    );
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
      name: token.shop_id, // #3638
      email: shop.email,
      photoURL: null,
      currency: shop.currency,
      plan_name: shop.plan_name,
      timezone: shop.iana_timezone,
    };
  }
}
