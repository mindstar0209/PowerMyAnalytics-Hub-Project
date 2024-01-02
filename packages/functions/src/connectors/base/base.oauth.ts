import * as express from 'express';
import * as functions from 'firebase-functions';
import {OAuth2} from 'oauth';
import * as oauth2 from 'simple-oauth2';
import {wait} from '../../../../shared/utils/wait/wait';
import {AuthorizationError, CodedError, ServerError} from '../../utils/errors/errors';
import {Analytics} from '../../utils/ga/ga';
import * as cookieParser from 'cookie-parser';
import * as cors from 'cors';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import {ProviderAccountDocument} from './account.document';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from './data-response/data-response';
import {LogsService} from '../../services/logs/logs.service';
import {ProviderAccount} from '../../../../shared/types/account';
import {ConnectorColor} from '../../../../shared/interfaces/connector-color';
import {accountsService, notificationsService, organizationsService} from '../../services';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
const {AuthorizationCode} = require('simple-oauth2');

const md5 = require('js-md5');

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

  authScope?: string | string[];
}

export abstract class ConnectorOAuthProvider<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends AuthenticationConfig = AuthenticationConfig
> {
  // Provider meta-data
  abstract readonly title: string;
  abstract readonly color: ConnectorColor;
  readonly logoName: string = this.type + '/' + this.type;

  // Define the authorization type this connector has
  public readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client();

  protected readonly oAuthScope: string | string[] | null = this.config.authScope || null;
  // Some connectors need a delay between getting access token and profile
  protected tokenProfileDelay = 0;

  protected constructor(public type: string, public config: R) {
    this.oAuthScope = this.config.authScope || null;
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

  createSimpleOAuth2Client(config?: oAuth2Config): oauth2.OAuthClient {
    const newConfig: oAuth2Config = config || {
      clientId: '',
      clientSecret: '',
      tokenHost: 'http://null.com', // Can't be empty, must be valid host
      tokenPath: '/', // Can't be empty
      authorizationPath: '/', // Can't be empty
    };

    const createdConfig = {
      client: {
        id: newConfig.clientId,
        secret: newConfig.clientSecret,
      },
      auth: {
        tokenHost: newConfig.tokenHost,
        tokenPath: newConfig.tokenPath,
        authorizeHost: newConfig.authorizationHost,
        authorizePath: newConfig.authorizationPath,
      },
    };
    return new AuthorizationCode(createdConfig);
  }

  createOAuth2Client(config: oAuth2Config): OAuth2 {
    return new OAuth2(
      config.clientId,
      config.clientSecret,
      config.tokenHost,
      config.authorizationPath,
      config.tokenPath
    );
  }

  async createAccount(organizationId: string, token: oauth2.Token, extra?: Dictionary) {
    // Some connectors require a wait time before first token and profile request
    await wait(this.tokenProfileDelay);

    // Get profile
    const organizationReference = await organizationsService.organizationRef(organizationId);
    const account = (await this.account(token, organizationReference, extra)) as unknown as T;
    account.type = this.type; // Add provider type

    // Create GA Page view
    const organizationSnapshot = await organizationReference.get();
    const clientId = organizationSnapshot.exists ? organizationSnapshot.get('trackers.ga.latestClientId') : undefined;
    const extraParams = {cd7: account.type};
    await Analytics.pageView(
      clientId,
      null,
      organizationId,
      {
        path: '/vp/organizations/providers/add',
        title: 'Power My Analytics - Add Provider Account ' + account.type,
      },
      extraParams
    );

    account.token = {...token, refresh_token: token.refresh_token || null}; // To prevent undefined insertion to the database
    console.info('Got account', account);

    if (!('id' in account)) {
      throw new ServerError('Account ID undefined');
    }

    // id cannot contain period for database reasons
    account.id = String(account.id).replace(/[./]/g, '-');

    // make sure properties are not undefined
    account.email = account.email || null;
    account.photoURL = account.photoURL || null;

    // Set default image if doesn't exist
    if (!account.photoURL && account.email) {
      account.photoURL = 'https://www.gravatar.com/avatar/' + md5(account.email);
    }

    const accountId = this.id(account);
    await accountsService.create(accountId, account); // Add document to firestore
    await accountsService.addOrganization(accountId, organizationId);

    return account;
  }

  async lostAccountCredentials(account: T, message = '') {
    const accountId = this.id(account);
    await accountsService.update(accountId, {'token.invalid': true, 'token.message': message});
    await notificationsService.notifyAccountTokenExpired(
      accountsService.accountRef(accountId),
      this.type,
      account.name,
      account.organizations || []
    );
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

  isTokenExpired(token: oauth2.Token) {
    // Expired and not a long-lived token
    return (
      token.token.expires_at && token.token.expires_at.getTime() - 10 * 1000 < Date.now() && token.token.expires_in > 0
    );
  }

  async getToken(accountSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const account: T = accountSnapshot.data() as T;
    return this.getTokenByData(account);
  }

  async getScopes(
    accountSnapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<Dictionary<{label: string; isAuthorized: boolean}>> {
    return {general: {label: "Currently this provider doesn't support specific scopes", isAuthorized: true}};
  }

  getAllScopes(): string[] {
    if (Array.isArray(this.oAuthScope)) {
      return this.oAuthScope;
    }
    if (typeof this.oAuthScope === 'string') {
      return this.oAuthScope.split(' ');
    }
    return [];
  }

  getAuthorizedScopes(
    accountScopes: string[],
    scopeLabels: Dictionary<string> = {}
  ): Dictionary<{label: string; isAuthorized: boolean}> {
    const scopesDictionary: Dictionary<any> = {};
    const allScopes: string[] = this.getAllScopes();

    allScopes.forEach((s: string) => {
      const label = scopeLabels[s] ?? s;
      const isAuthorized = accountScopes.includes(s);
      scopesDictionary[s] = {label, isAuthorized};
    });

    return scopesDictionary;
  }

  async getTokenByData(account: T) {
    ConnectorOAuthProvider.formatExpiresAt(account.token);
    let token = this.simpleOAuth2Client.accessToken.create(account.token);

    if (this.isTokenExpired(token)) {
      if (!token.token.refresh_token && !token.token.credentials) {
        throw new AuthorizationError('Could not refresh access token without refresh_token or credentials');
      }

      console.info('Token expired, refreshing', token.token);

      try {
        if (token.token.credentials) {
          token = await this.getAccessToken(token.token.credentials, 'client_credentials', account);
        } else {
          token = await this.getAccessToken(token.token.refresh_token, 'refresh_token', account);

          if (!token.token.access_token) {
            // https://github.com/Power-My-Analytics/issues/issues/2482#issuecomment-1005910744
            console.error(token);
            throw new AuthorizationError('missing access token');
          }
        }

        // await gaEvent(userKey, {category: this.serviceName, action: `Refreshed access token`}); TODO

        console.info('Refresh Token Result', token.token);
        console.info('Expires At', token.token.expires_at);

        console.info('Setting token', token.token);
        token.token.recievedAt = new Date();
        await accountsService.setToken(this.id(account), token.token);
      } catch (e) {
        console.warn('Failed to refresh token', e);
        // Wait 5 seconds to check if a parallel process refreshed token successfully
        await wait(5000);

        const newAccountRef = accountsService.accountRef(this.id(account));
        const newAccountSnapshot = await newAccountRef.get();
        const newAccount = newAccountSnapshot.data() as T;
        ConnectorOAuthProvider.formatExpiresAt(newAccount.token);

        token = this.simpleOAuth2Client.accessToken.create(newAccount.token);

        if (this.isTokenExpired(token)) {
          await LogsService.log(newAccountRef, 'tokenRefreshFailed');
          await notificationsService.notifyAccountTokenExpired(
            newAccountRef,
            this.type,
            account.name,
            account.organizations || []
          );
          // Failed to refresh token
          throw new AuthorizationError(
            'Access Token Expired, please disconnect and reconnect | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/disconnect-and-reconnect-a-source-from-your-hub'
          );
        }
      }
    }

    return token.token;
  }

  abstract account(
    tokenObj: oauth2.Token,
    organizationRef?: FirebaseFirestore.DocumentReference,
    extra?: Dictionary
  ): Promise<Omit<T, 'token' | 'type' | 'organizations'>>;

  id(account: T): string {
    return this.type + '-' + String(account.id);
  }

  abstract tokenRequest(req: express.Request, res: express.Response): Promise<void>;

  // Check if asynchronous report detailed in `reportInfo` is ready
  async asyncReportStatus(account: T, dateRange: DateRange, config: any, reportInfo: any): Promise<any> {
    throw new Error('asyncReportStatus is not implemented in the provider');
  }

  // Download the asynchronous report detailed in `reportInfo` and `reportStatus`
  async asyncReportData(
    account: T,
    dateRange: DateRange,
    config: any,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    throw new Error('asyncReportData is not implemented  in the provider');
  }

  queryString(obj: any) {
    // In node 10 can be replaced with "String(new URLSearchParams(obj))"
    return Object.keys(obj)
      .reduce((a, k) => {
        const values: any[] = Array.isArray(obj[k]) ? obj[k] : [obj[k]];
        return values.reduce((b, v) => b.concat([k + '=' + encodeURIComponent(v)]), a);
      }, [])
      .join('&');
  }

  exportToken(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    if (this.oAuthType === OAUTH_TYPES.CLIENT_CREDENTIALS) {
      app.use(authMiddleware); // Add authorization
      app.use(organizationMiddleware); // Validate organization
      app.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    }
    app.use(pageViewMiddleware(this.type, 'token', 'Token ' + this.title)); // Track Page View
    app.use(cookieParser()); // Add cookies
    app.get('/', this.tokenRequest.bind(this));
    app.use(errorMiddleware); // Handle errors

    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    return {
      token: this.exportToken(runTimeOpts),
    };
  }

  protected async requestToken(
    client: OAuth2,
    code: any,
    details: any,
    grantType: GRANT_TYPE
  ): Promise<oauth2.AccessToken> {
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

  protected abstract getAccessToken(
    code: any,
    grantType: GRANT_TYPE,
    account?: ProviderAccount
  ): Promise<oauth2.AccessToken>;
}
