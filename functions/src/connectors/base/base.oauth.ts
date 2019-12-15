import * as crypto from 'crypto';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {OAuth2} from 'oauth';
import * as oauth2 from 'simple-oauth2';
import {wait} from '../../../../shared/utils/wait/wait';
import {AccountsService} from '../../services/accounts.service';
import {AuthorizationError} from '../../utils/errors/errors';
import {Analytics} from '../../utils/ga/ga';
import * as cookieParser from 'cookie-parser';
import * as cors from 'cors';
import {OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import {ProviderAccountDocument} from './account.document';
import * as md5 from 'js-md5';

export interface oAuth2Config {
  clientId: string;
  clientSecret: string;

  tokenHost: string;
  tokenPath: string;

  authorizationHost?: string;
  authorizationPath: string;
}

export interface AuthenticationConfig {
  tokenHost: string;
  tokenPath: string;

  authScope?: string;
}


export abstract class ConnectorOAuthProvider<T extends ProviderAccountDocument = ProviderAccountDocument, R extends AuthenticationConfig = AuthenticationConfig> {
  // Provider meta-data
  abstract readonly title: string;
  abstract readonly color: { base: string, contrast: string };
  readonly logoName: string = this.type + '/' + this.type;

  // Define the authorization type this connector has
  public readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;

  protected readonly oAuthScope: string | null = this.config.authScope || null;
  // Some connectors need a delay between getting access token and profile
  protected tokenProfileDelay: number = 0;
  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: { [key: string]: string } = {};

  protected constructor(public type: string, protected config: R) {
    this.oAuthScope = this.config.authScope || null;
  }

  createSimpleOAuth2Client(config: oAuth2Config): oauth2.OAuthClient {
    return oauth2.create({
      client: {
        id: config.clientId,
        secret: config.clientSecret,
      },
      auth: {
        tokenHost: config.tokenHost,
        tokenPath: config.tokenPath,
        authorizeHost: config.authorizationHost,
        authorizePath: config.authorizationPath
      }
    });
  }

  createOAuth2Client(config: oAuth2Config): OAuth2 {
    return new OAuth2(config.clientId, config.clientSecret, config.tokenHost, config.authorizationPath, config.tokenPath);
  }

  async createAccount(organizationId: string, token: oauth2.Token) {
    // Some connectors require a wait time before first token and profile request
    await wait(this.tokenProfileDelay);

    // Get profile
    const account = (await this.account(token)) as T;
    account.type = this.type; // Add provider type
    await Analytics.event(null, organizationId, {category: this.type, action: `Got account account`});
    account.token = {...token, refresh_token: token.refresh_token || null}; // To prevent undefined insertion to the database
    console.info('Got account', account);

    if (!('id' in account)) {
      throw new Error('Account ID undefined')
    }

    // Set default image if doesn't exist
    if (!account.photoURL && account.email) {
      account.photoURL = 'https://www.gravatar.com/avatar/' + md5(account.email)
    }

    const accountId = this.id(account);
    await AccountsService.create(accountId, account); // Add document to firestore
    return AccountsService.addOrganization(accountId, organizationId);
  }

  async getToken(accountRef: FirebaseFirestore.DocumentSnapshot) {
    let account = accountRef.data() as T;
    account.token.expires_at = account.token.expires_at.toDate();
    let token = this.simpleOAuth2Client.accessToken.create(account.token);


    const expired = (aToken: oauth2.Token) => aToken.expired() && aToken.token.expires_in > 0; // Expired and not a long-lived token

    if (expired(token)) {
      if (!token.token.refresh_token && !token.token.credentials) {
        throw new AuthorizationError('Could not refresh access token without refresh_token or credentials');
      }

      console.info('Token expired, refreshing', token.token);
      // const tokenRef = accountRef.child('token');

      try {
        try {
          if (token.token.credentials) {
            token = await this.getAccessToken(token.token.credentials, 'client_credentials');
          } else {
            token = await this.getAccessToken(token.token.refresh_token, 'refresh_token');
          }

          // await gaEvent(userKey, {category: this.serviceName, action: `Refreshed access token`}); TODO

          console.info('Refresh Token Result', token.token);
          console.info('Expires At', token.token.expires_at);

          console.info('Setting token', token.token);
          await AccountsService.setToken(this.id(account), token.token);
        } catch (e) {
          console.warn('Failed to refresh token', e);
          // Wait 5 seconds to check if a parallel process refreshed token successfully
          await wait(5000);

          const newAccountRef = await AccountsService.accountRef(accountRef.id).get();
          account = newAccountRef.data() as T;

          token = this.simpleOAuth2Client.accessToken.create(account.token);
          if (expired(token)) {
            // TODO notify user that token expired
            throw new Error('Access Token Expired, removing account from database');
          }
        }
      } catch (e) {
        // await gaError(userKey, this.serviceName, e.message); // TODO
        throw e;
      }
    }

    return token.token;
  }

  abstract async account(tokenObj: oauth2.Token): Promise<Omit<T, 'token' | 'type' | 'organizations'>>;

  id(account: T): string {
    return this.type + '-' + String(account.id);
  }


  protected async getAccessToken(code: any, grant_type = 'authorization_code', extra: any = null): Promise<oauth2.AccessToken> {
    let client: OAuth2 = this.OAuth2Client;

    const details: any = {grant_type};

    switch (grant_type) {
      case 'authorization_code':
        if (extra.cookies.state !== extra.query.state) {
          console.error('State validation failed', extra.query);
          throw new Error('State validation failed');
        }
        details.redirect_uri = this.redirectUri;
        break;
      case 'client_credentials':
        if (this.oAuthScope) {
          details.scope = this.oAuthScope;
        }

        // Create a new client for these clientId and clientSecret
        const config: AuthenticationConfig = Object.assign({}, this.config, {
          clientId: code.clientId,
          clientSecret: code.clientSecret,
          authorizationPath: null
        });
        client = this.createOAuth2Client(config);
        break;
      case 'refresh_token':
        break;
      default:
        throw new Error('Unknown grant type: ' + grant_type);
    }

    console.info('Request details', details);

    return new Promise((resolve, reject) => {
      client.getOAuthAccessToken(code, details, (e, access, refresh, oauth_result) => {
        console.info('getOAuthAccessToken', {access, refresh, oauth_result});

        if (e) {
          if (e.data.error === 'invalid_grant') {
            reject(new AuthorizationError('Disconnecting user from account'));
          } else {
            console.error('Error getting access token:', grant_type, 'code', code, 'error', e);
            reject(e);
          }
        } else if (oauth_result.error) {
          reject(oauth_result);
        } else {
          oauth_result.refresh_token = refresh;
          if (!oauth_result.refresh_token && grant_type === 'refresh_token') {
            oauth_result.refresh_token = code;
          }
          if (grant_type === 'client_credentials') {
            oauth_result.credentials = code;
            oauth_result.refresh_token = null; // system not allowed undefined refresh token
          }
          resolve(this.simpleOAuth2Client.accessToken.create(oauth_result));
        }
      });
    });
  }

  abstract tokenRequest(req: express.Request, res: express.Response): Promise<void>;

  exportToken() {
    const tokenApp = express();
    tokenApp.use(cors({origin: true})); // Allow cross-origin requests
    if (this.oAuthType === OAUTH_TYPES.CLIENT_CREDENTIALS) {
      tokenApp.use(authMiddleware); // Add authorization
      tokenApp.use(organizationMiddleware); // Validate organization
      tokenApp.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    }
    tokenApp.use(cookieParser()); // Add cookies
    const handler = this.tokenRequest.bind(this);
    tokenApp.get('/', handler.bind(this));

    return functions.https.onRequest(tokenApp);
  }


  exports() {
    return {
      token: this.exportToken()
    };
  }
}




