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
import {firebaseConfiguration} from '../../config/firebase';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {RoleAction} from '../../utils/permission/role';
import {ProviderAccountDocument} from './account.document';
import * as md5 from 'js-md5';

export interface AuthenticationConfig {
  clientId: string;
  clientSecret: string;

  tokenHost: string;
  tokenPath: string;

  authorizationHost?: string;
  authorizationPath: string;

  authScope?: string;

  redirectUri?: string;
}


export abstract class ConnectorOAuthProvider<T extends ProviderAccountDocument = ProviderAccountDocument> {
  // Provider meta-data
  abstract readonly title: string;
  abstract readonly color: { base: string, contrast: string };
  readonly logoName: string = this.type + '/' + this.type;

  // Define the authorization type this connector has
  public readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;

  // Redirect URI for authentication
  public readonly redirectUri: string = this.config.redirectUri || firebaseConfiguration.cloudFunctions + `connectors-${this.type}-token`;

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = ConnectorOAuthProvider.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = ConnectorOAuthProvider.createOAuth2Client(this.config);
  protected readonly oAuthScope: string | null = this.config.authScope || null;
  // Some connectors need a delay between getting access token and profile
  protected tokenProfileDelay: number = 0;
  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: { [key: string]: string } = {};

  protected constructor(public type: string, protected config: AuthenticationConfig) {
    this.oAuthScope = this.config.authScope || null;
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
        authorizeHost: config.authorizationHost,
        authorizePath: config.authorizationPath
      }
    });
  }

  static createOAuth2Client(config: AuthenticationConfig): OAuth2 {
    return new OAuth2(config.clientId, config.clientSecret, config.tokenHost, config.authorizationPath, config.tokenPath);
  }

  redirect(req: express.Request, res: express.Response) {
    // Get state or create if doesn't exists
    const state = encrypt(req.query.organizationId) + ':' + crypto.randomBytes(4).toString('hex');
    console.info('Setting verification state:', state);

    res.cookie('state', state.toString(), {maxAge: 3600 * 1000});

    let redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: state,
      ...this.additionalRedirectAuthFields
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    redirectUri = redirectUri.replace('http:///', 'http://').replace('https:///', 'https://');

    console.info('redirectUri', redirectUri);

    return res.json({uri: redirectUri});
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
    await AccountsService.update(accountId, account); // Add document to firestore
    return AccountsService.addOrganization(accountId, organizationId);
  }

  async userGrantTokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.log(JSON.stringify(req.cookies));

    if (req.query.code && !req.cookies.state) {
      console.error('Code or state expired');
      res.status(500).send({message: 'State cookie not set or expired. Maybe you took too long to authorize. Please try again. If you are using Safari, try a different browser.'});
      return;
    }

    // Try to decrypt the organization ID from the state cookie
    let organizationId;
    try {
      organizationId = decrypt(req.cookies.state.split(':')[0])
    } catch (e) {
      res.status(500).send({message: 'State cookie defective'});
      return;
    }

    // Track page view
    await Analytics.pageView(null, organizationId, {
      path: this.type + '/token',
      title: 'Token ' + this.type
    });

    const snapshot = await OrganizationsService.organizationRef(organizationId).get();
    if (!snapshot.exists) {
      res.status(404).send({entity: 'organization'});
      return;
    }

    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query.code, 'authorization_code', req);

    try {
      await this.createAccount(organizationId, token);
      const autoClose = '<script>if (window.top) { window.top.close() }</script>';
      res.send('Success! You can close this tab.' + autoClose)
    } catch (e) {
      await Analytics.error(req.uid, organizationId, this.type, e.message);
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }

  async clientCredentialsTokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.info('User', req.uid, 'Organization', req.query.organizationId);

    await Analytics.pageView(req.uid, req.query.organizationId, {
      path: this.type + '/token',
      title: 'Token ' + this.type
    });

    // Get access token
    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query, 'client_credentials', req);

    try {
      await this.createAccount(req.query.organizationId, token)
    } catch (e) {
      await Analytics.error(req.uid, req.query.organizationId, this.type, e.message);
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }

  async getToken(accountRef: FirebaseFirestore.DocumentSnapshot) {
    let account = accountRef.data() as T;
    console.log(account.token.expires_at)
    account.token.expires_at = account.token.expires_at.toDate();
    console.log(account.token.expires_at)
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

  exportToken() {
    const tokenApp = express();
    tokenApp.use(cors({origin: true})); // Allow cross-origin requests
    if (this.oAuthType === OAUTH_TYPES.CLIENT_CREDENTIALS) {
      tokenApp.use(authMiddleware); // Add authorization
      tokenApp.use(organizationMiddleware); // Validate organization
      tokenApp.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    }
    tokenApp.use(cookieParser()); // Add cookies
    const handler = this.oAuthType === OAUTH_TYPES.CLIENT_CREDENTIALS ? this.clientCredentialsTokenRequest : this.userGrantTokenRequest;
    tokenApp.get('/', handler.bind(this));

    return functions.https.onRequest(tokenApp);
  }

  exportRedirect() {
    const redirectApp = express();
    redirectApp.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    redirectApp.use(authMiddleware); // Add authorization
    redirectApp.use(organizationMiddleware); // Validate organization
    redirectApp.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    redirectApp.use(cookieParser()); // Add cookies
    redirectApp.get('/', this.redirect.bind(this));
    return functions.https.onRequest(redirectApp)
  }


  exports() {
    const ex: any = {
      token: this.exportToken()
    };

    // If needed, export redirect method
    if (this.oAuthType === OAUTH_TYPES.USER_GRANT) {
      ex.redirect = this.exportRedirect()
    }

    return ex;
  }
}
