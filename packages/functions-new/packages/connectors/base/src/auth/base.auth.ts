import {ProviderAccountDocument} from '../../../../../../connectors/base/account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../../../../../shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {OAuth2} from 'oauth';
import {AuthorizationError, CodedError, ServerError} from '../../../../../../utils/errors/errors';
import {ProviderAccount} from '../../../../../../../../shared/types/account';
import {OrganizationsService} from '../../../../../../services/organizations/organizations.service';
import {Analytics} from '../../../../../../utils/ga/ga';
import {AccountsService} from '../../../../../../services/accounts.service';
import {wait} from '../../../../../../../../shared/utils/wait/wait';
import {LogsService} from '../../../../../../services/logs/logs.service';
import * as express from 'express';
import {authMiddleware} from '../../../../../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../../../../../http/middlewares/organization.middleware';
import {pageViewMiddleware} from '../../../../../../http/middlewares/pageview.middleware';
import {RoleAction} from '../../../../../../utils/permission/role';
import {errorMiddleware} from '../../../../../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as md5 from 'js-md5';
import * as cors from 'cors';
import * as cookieParser from 'cookie-parser';
import {Provider} from '../base.provider';

export interface AuthenticationConfig {
  tokenHost: string;
  tokenPath: string;

  authScope?: string | string[];
}

export interface oAuth2Config extends AuthenticationConfig {
  clientId: string;
  clientSecret: string;

  authorizationHost?: string;
  authorizationPath: string;

  redirectUri?: string;
}


export abstract class Auth<T extends ProviderAccountDocument = ProviderAccountDocument, R extends AuthenticationConfig = AuthenticationConfig> {
  abstract readonly oAuthType: OAUTH_TYPES;

  // Define the authorization type this connector has
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client();

  protected readonly oAuthScope: string | string[] | null = this.config.authScope || null;

  protected constructor(public provider: Provider, public config: R) {
  }

  private static formatExpiresAt(token: oauth2.Token) {
    if (token.expires_at) {
      if (typeof token.expires_at === 'string') {
        token.expires_at = new Date(token.expires_at);
      } else if (!(token.expires_at instanceof Date)) {
        token.expires_at = token.expires_at.toDate();
      }
    }
  }

  private static isTokenExpired(token: oauth2.Token) {
    // Expired and not a long-lived token
    return token.token.expires_at &&
      (token.token.expires_at.getTime() - 10 * 1000) < Date.now() &&
      token.token.expires_in > 0;
  }

  createSimpleOAuth2Client(config?: oAuth2Config): oauth2.OAuthClient {
    const newConfig: oAuth2Config = config || {
      clientId: '',
      clientSecret: '',
      tokenHost: 'http://null.com', // Can't be empty, must be valid host
      tokenPath: '/', // Can't be empty
      authorizationPath: '/' // Can't be empty
    };

    return oauth2.create({
      client: {
        id: newConfig.clientId,
        secret: newConfig.clientSecret,
      },
      auth: {
        tokenHost: newConfig.tokenHost,
        tokenPath: newConfig.tokenPath,
        authorizeHost: newConfig.authorizationHost,
        authorizePath: newConfig.authorizationPath
      }
    });
  }

  createOAuth2Client(config: oAuth2Config): OAuth2 {
    return new OAuth2(config.clientId, config.clientSecret, config.tokenHost, config.authorizationPath, config.tokenPath);
  }

  protected async requestToken(client: OAuth2, code: any, details: any, grantType: GRANT_TYPE): Promise<oauth2.AccessToken> {
    return new Promise((resolve, reject) => {

      console.info({code});
      console.info({details});

      client.getOAuthAccessToken(code, details, (e, access, refresh, oauth_result) => {
        console.info('getOAuthAccessToken', {access, refresh, oauth_result});

        if (e) {
          if (typeof e.data === 'string') {
            try {
              e.data = JSON.parse(e.data);
            } catch (jsonError) {
              console.warn('Failed to parse JSON error');
            }
          }

          if (e.statusCode && e.data.error_description) {
            reject(new CodedError(e.statusCode, e.data.error_description));
          } else if (e.data.error === 'invalid_grant') {
            reject(new AuthorizationError('Failed to get token for given credentials'));
          } else {
            console.error('Error getting access token:', grantType, 'code', code, 'error', e);
            reject(e);
          }
        } else if (oauth_result.error) {
          reject(oauth_result);
        } else {
          oauth_result.refresh_token = refresh;
          if (!oauth_result.refresh_token && grantType === 'refresh_token') {
            oauth_result.refresh_token = code;
          }
          if (grantType === 'client_credentials') {
            oauth_result.credentials = code;
            oauth_result.refresh_token = null; // system not allowed undefined refresh token
          }

          resolve(this.simpleOAuth2Client.accessToken.create(oauth_result));
        }
      });
    });
  }

  protected abstract getAccessToken(code: any, grantType: GRANT_TYPE, account?: ProviderAccount): Promise<oauth2.AccessToken>;

  async createAccount(organizationId: string, token: oauth2.Token) {
    // Get profile
    const organizationReference = await OrganizationsService.organizationRef(organizationId);
    const account = (await this.provider.account(token, organizationReference)) as T;
    account.type = this.provider.type; // Add provider type

    // Create GA Page view
    const organizationSnapshot = await organizationReference.get();
    const clientId = (organizationSnapshot.exists) ? organizationSnapshot.get('trackers.ga.latestClientId') : undefined;
    const extraParams = {cd7: account.type};
    await Analytics.pageView(clientId, null, organizationId, {
      path: '/vp/organizations/providers/add',
      title: 'Power My Analytics - Add Provider Account ' + account.type
    }, extraParams);

    account.token = {...token, refresh_token: token.refresh_token || null}; // To prevent undefined insertion to the database
    console.info('Got account', account);

    if (!('id' in account)) {
      throw new ServerError('Account ID undefined');
    }

    // id cannot contain period for database reasons
    account.id = String(account.id)
      .replace(/[./]/g, '-');

    // make sure properties are not undefined
    account.email = account.email || null;
    account.photoURL = account.photoURL || null;

    // Set default image if doesn't exist
    if (!account.photoURL && account.email) {
      account.photoURL = 'https://www.gravatar.com/avatar/' + md5(account.email);
    }

    const accountId = this.provider.id(account);
    await AccountsService.create(accountId, account); // Add document to firestore
    return AccountsService.addOrganization(accountId, organizationId);
  }

  async getAccount(accountSnapshot: FirebaseFirestore.DocumentSnapshot): Promise<T> {
    const account: T = accountSnapshot.data() as T;
    return this.getAccountByData(account);
  }

  // Returns the same account, but validates that the token didn't expire
  async getAccountByData(account: T): Promise<T> {
    const token = await this.getTokenByData(account);
    return {...account, token};
  }


  async getToken(accountSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const account: T = accountSnapshot.data() as T;
    return this.getTokenByData(account);
  }

  async getTokenByData(account: T) {
    Auth.formatExpiresAt(account.token);
    let token = this.simpleOAuth2Client.accessToken.create(account.token);

    if (Auth.isTokenExpired(token)) {
      if (!token.token.refresh_token && !token.token.credentials) {
        throw new AuthorizationError('Could not refresh access token without refresh_token or credentials');
      }

      console.info('Token expired, refreshing', token.token);

      try {
        if (token.token.credentials) {
          token = await this.getAccessToken(token.token.credentials, 'client_credentials', account);
        } else {
          token = await this.getAccessToken(token.token.refresh_token, 'refresh_token', account);
        }

        // await gaEvent(userKey, {category: this.serviceName, action: `Refreshed access token`}); TODO

        console.info('Refresh Token Result', token.token);
        console.info('Expires At', token.token.expires_at);

        console.info('Setting token', token.token);
        await AccountsService.setToken(this.provider.id(account), token.token);
      } catch (e) {
        console.warn('Failed to refresh token', e);
        // Wait 5 seconds to check if a parallel process refreshed token successfully
        await wait(5000);

        const newAccountRef = AccountsService.accountRef(this.provider.id(account));
        const newAccountSnapshot = await newAccountRef.get();
        const newAccount = newAccountSnapshot.data() as T;
        Auth.formatExpiresAt(newAccount.token);

        token = this.simpleOAuth2Client.accessToken.create(newAccount.token);

        if (Auth.isTokenExpired(token)) {
          await LogsService.log(newAccountRef, 'tokenRefreshFailed');
          await this.provider.lostAccountCredentials(newAccount);
          throw new AuthorizationError('Access Token Expired, could not refresh');
        }
      }
    }

    return token.token;
  }

  abstract tokenRequest(req: express.Request, res: express.Response): Promise<void>;


  exportToken() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    if (this.oAuthType === OAUTH_TYPES.CLIENT_CREDENTIALS) {
      app.use(authMiddleware); // Add authorization
      app.use(organizationMiddleware); // Validate organization
      app.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    }
    app.use(pageViewMiddleware(this.provider.type, 'token', 'Token ' + this.provider.metadata.title)); // Track Page View
    app.use(cookieParser()); // Add cookies
    app.get('/', this.tokenRequest.bind(this));
    app.use(errorMiddleware); // Handle errors

    return functions.https.onRequest(app);
  }

  exports() {
    return {
      token: this.exportToken()
    };
  }

}




