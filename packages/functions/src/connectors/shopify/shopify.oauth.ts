import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ShopifyAuthenticationConfig, shopifyAuthenticationConfig} from './shopify.config';
import {GraphQLClient} from 'graphql-request';
import {AuthorizationError, BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import * as express from 'express';
import {RequestHandler} from 'express';
import * as crypto from 'crypto';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as cors from 'cors';
import * as cookieParser from 'cookie-parser';
import * as functions from 'firebase-functions';
import {ConnectorTwoStepOAuthProvider} from '../base/base.oauth.two-step';
import {OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {TempService} from '../../services/temp.service';
import {functionsURL} from '../../firebase';
import {accountsService} from '../../services';

export interface ShopifyAccount extends ProviderAccountDocument {
  currency: string;
  plan_name: string;
  timezone: string;
}

// https://shopify.dev/apps/auth/oauth/getting-started#step-2-verify-the-installation-request
const verifyInstallationRequest = (reqQuery: any) => {
  console.log('query', reqQuery);

  const hmac = reqQuery.hmac;

  const query = {...reqQuery};
  delete query.hmac;

  const keys = Object.keys(query).sort();
  const message = keys.map(key => `${key}=${query[key]}`).join('&');

  console.log('message', message);
  const hash = crypto.createHmac('sha256', shopifyAuthenticationConfig.apiSecretKey).update(message).digest('hex');

  if (hash !== hmac) {
    throw new AuthorizationError();
  }
};

// https://shopify.dev/apps/auth/oauth/getting-started#step-2-verify-the-installation-request
const shopifyAuthMiddleware: RequestHandler = async (req, res, next) => {
  verifyInstallationRequest(req.query);

  next();
};

export class ShopifyOAuthProvider extends ConnectorTwoStepOAuthProvider<ShopifyAccount, ShopifyAuthenticationConfig> {
  title = 'Shopify';
  color = {base: '#92B558', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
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
  ]);

  constructor() {
    super('shopify', shopifyAuthenticationConfig);
  }

  extractShopId(shop: string) {
    let shopId = shop.split('.')[0];
    if (shopId.startsWith('https://')) {
      // remove https:// from shop id #1819
      shopId = shopId.split('https://')[1];
    }

    // https://shopify.dev/apps/auth/oauth/getting-started#security-checks
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*/.test(shopId)) {
      throw new BadRequestError('Invalid store address');
    }

    return shopId;
  }

  async shopifyRedirect(req: express.Request, res: express.Response): Promise<express.Response | void> {
    // Unlike any other connector, Shopify wants to start authentication from their UI
    // Instead of user's organizationId, we use the shopify default organizationId
    req.query.organizationId = shopifyAuthenticationConfig.defaultOrganizationId;
    const redirectUri = await this.getAuthorizeURL(req, res);

    console.info('redirectUri', redirectUri);

    res.redirect(redirectUri);
  }

  async getAuthorizeURL(req: express.Request, res: express.Response): Promise<string> {
    const url = await super.getAuthorizeURL(req, res);

    const shop = req.query.shop as string;
    if (!shop) {
      throw new BadRequestError('Missing store address');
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
        await accountsService.removeOrganization(accountId, shopifyAuthenticationConfig.defaultOrganizationId);
        await super.tokenRequestResponse(req, res);
      } else {
        throw new BadRequestError('Malformed request, please try authentication again');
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
    if (req.query.organizationId !== shopifyAuthenticationConfig.defaultOrganizationId) {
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

    // https://shopify.dev/apps/auth/oauth/getting-started#confirm-the-requested-scopes
    const requiredScopes = (shopifyAuthenticationConfig.authScope as string).split(',');
    if (requiredScopes.some(scope => !token.scopes.includes(scope))) {
      throw new BadRequestError('Missing required scopes');
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async restRequest(path: string, token: oauth2.Token, otherParams: any = {}): Promise<any> {
    const url = path.startsWith('https') ? path : `https://${path}?${new URLSearchParams(otherParams)}`;
    console.info('requesting Shopify REST', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        // new users use our public app with access_token, old users use their private app with admin_api_password
        'x-shopify-access-token': token.access_token || token.admin_api_password,
      },
    });
    const json = await res.json();

    // Pagination
    const nextLink = res.headers.get('Link');
    if (nextLink) {
      const pattern = /<([^>]+)>;\s*rel="next"/;
      const match = nextLink.match(pattern);

      if (match) {
        const nextPage = match[1];
        console.log('In pagination');
        const next = await this.restRequest(nextPage, token);
        json['orders'] = json['orders'].concat(next['orders']);
      }
    }

    return json;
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
      name: token.shop_id, // #3638
      email: res.email,
      photoURL: null,
      currency: res.currency,
      plan_name: res.plan_name,
      timezone: res.iana_timezone,
    };
  }

  // Start authentication from Shopify UI (Defined with the App URL here: https://partners.shopify.com/1220088/apps/3220845/edit)
  exportShopifyRedirect(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(shopifyAuthMiddleware); // Verify the installation request
    app.use(pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.title)); // Track Page View
    app.use(cookieParser()); // Add cookies
    app.get('/', this.shopifyRedirect.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    const ex: any = super.exports(runTimeOpts);
    ex.shopifyRedirect = this.exportShopifyRedirect(runTimeOpts);

    return ex;
  }
}
