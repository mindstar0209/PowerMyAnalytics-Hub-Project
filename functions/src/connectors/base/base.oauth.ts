import * as crypto from 'crypto';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {OAuth2} from 'oauth';
import * as oauth2 from 'simple-oauth2';
import {wait} from '../../../../shared/utils/wait/wait';
import {OAUTH_REDIRECT_URI} from '../../config/config';
import {AccountsService} from '../../services/accounts.service';
import {AuthorizationError} from '../../utils/errors/errors';
import {Analytics} from '../../utils/ga/ga';
import * as cors from 'cors';
import * as cookieParser from 'cookie-parser';

export enum OAUTH_TYPES {
  USER_GRANT = 'USER_GRANT',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS'
}

export interface AuthenticationConfig {
  clientId: string;
  clientSecret: string;
  tokenHost: string;

  tokenPath: string;
  authorizationPath: string;

  authScope?: string;

  redirectUri?: string;
}

export interface Account {
  id: string;
  name: string;
  email: string | null;
  photoURL: string | null;
  token: oauth2.Token;
}

export abstract class ConnectorOAuthProvider<T extends Account = Account> {
  // Provider meta-data
  abstract readonly type: string;
  abstract readonly title: string;
  abstract readonly color: { base: string, contrast: string };


  public readonly redirectUri: string = this.config.redirectUri || OAUTH_REDIRECT_URI + this.serviceName;
  // Base service name, for identifying the provider
  public readonly baseServiceName: string;
  // Define the authorization type this connector has
  protected readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;
  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = ConnectorOAuthProvider.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = ConnectorOAuthProvider.createOAuth2Client(this.config); // TODO add type
  protected readonly oAuthScope: string | null = this.config.authScope || null;
  // Some connectors need a delay between getting access token and profile
  protected tokenProfileDelay: number = 0;
  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: { [key: string]: string } = {};

  protected constructor(protected serviceName: string, protected config: AuthenticationConfig) {
    this.oAuthScope = this.config.authScope || null;
    this.baseServiceName = serviceName.split('_')[0];
  }

  static createSimpleOAuth2Client(config: AuthenticationConfig): oauth2.OAuthClient {
    return oauth2.create({
      client: {
        id: config.clientId,
        secret: config.clientSecret,
      },
      auth: {
        tokenHost: config.tokenHost,
        tokenPath: config.tokenPath,
        authorizePath: config.authorizationPath
      }
    });
  }

  static createOAuth2Client(config: AuthenticationConfig): OAuth2 {
    return new OAuth2(config.clientId, config.clientSecret, config.tokenHost, config.authorizationPath, config.tokenPath);
  }

  redirect(req: express.Request, res: express.Response) {
    // Get state or create if doesn't exists
    const state = req.cookies.state || crypto.randomBytes(20).toString('hex');
    console.info('Setting verification state:', state);

    res.cookie('state', state.toString(), {
      maxAge: 3600 * 1000, // One hour
      secure: true,
      httpOnly: true
    });

    let redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: state,
      ...this.additionalRedirectAuthFields
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    redirectUri = redirectUri.replace('http:///', 'http://').replace('https:///', 'https://');

    console.info('Redirecting to:', redirectUri);
    res.redirect(redirectUri);
  }

  /**
   * Exchanges a given auth code passed in the 'code' URL query parameter for a Firebase auth token.
   * The request also needs to specify a 'state' query parameter which will be checked against the 'state' cookie.
   * The Firebase custom auth token, display name, photo URL and access token are sent back in a JSONP callback
   * function with function name defined by the 'callback' query parameter.
   */
  async oAuthTokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.info('User', req.authId);

    const organizationId = req.query.organizationId;
    await Analytics.pageView(req.uid, organizationId, {
      path: this.serviceName + '/token',
      title: 'Token ' + this.serviceName
    });

    try {
      if (!organizationId) {
        throw new Error('Must assign the token request to a specific organization.');
      }
      // TODO check user has access to this organization

      if (req.query.code && !req.cookies.state) {
        throw new Error('State cookie not set or expired. Maybe you took too long to authorize. Please try again. If you are using Safari, try a different browser.');
      }

      // Get access token
      const {token}: oauth2.AccessToken = req.query.type === 'client_credentials' ?
        await this.getAccessToken(req.query, 'client_credentials', req) :
        await this.getAccessToken(req.query.code, 'authorization_code', req);
      console.info('Token', token);

      // Some connectors require a wait time before first token and profile request
      await wait(this.tokenProfileDelay);

      // Get profile
      const account = (await this.account(token)) as T;
      await Analytics.event(req.uid, organizationId, {category: this.serviceName, action: `Got account account`});
      account.token = {...token, refresh_token: token.refresh_token || null}; // To prevent undefined insertion to the database
      console.info('Got account', account);

      if (!('id' in account)) {
        throw new Error('Account ID undefined')
      }

      await AccountsService.update(account.id, account); // Add document to firestore
      await AccountsService.addOrganization(account.id, organizationId);

      res.json({success: true});
    } catch (error) {
      await Analytics.error(req.uid, organizationId, this.serviceName, error.message);
      console.error(error);
      res.status(500);
      res.json({
        success: false,
        message: error.message
      });
    }
  }

  abstract async account(tokenObj: oauth2.Token): Promise<Omit<T, 'token'>>;

  id(account: T): string {
    return String(account.id);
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
        client = ConnectorOAuthProvider.createOAuth2Client(config);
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


  exports() {
    const tokenApp = express();
    tokenApp.use(cors({origin: true})); // Allow cross-origin requests
    tokenApp.use(cookieParser); // Add cookies
    tokenApp.get('/', this.oAuthTokenRequest.bind(this));

    const ex: any = {
      token: functions.https.onRequest(tokenApp)
    };

    if (this.oAuthType === OAUTH_TYPES.USER_GRANT) {
      const redirectApp = express();
      redirectApp.use(cookieParser); // Add cookies
      redirectApp.get('/', this.redirect.bind(this));
      ex.redirect = functions.https.onRequest(redirectApp)
    }

    return ex;
  }
}
