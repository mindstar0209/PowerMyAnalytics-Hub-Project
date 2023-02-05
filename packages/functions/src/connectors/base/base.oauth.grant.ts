import {ProviderAccountDocument} from './account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import * as express from 'express';
import * as oauth2 from 'simple-oauth2';
import * as cors from 'cors';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import * as cookieParser from 'cookie-parser';
import * as functions from 'firebase-functions';
import {AuthenticationConfig, ConnectorOAuthProvider} from './base.oauth';
import {OAuth2} from 'oauth';
import {BadRequestError, NotFoundError, ServerError} from '../../utils/errors/errors';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {functionsURL} from '../../firebase';
import {v4 as uuid} from 'uuid';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {organizationsService} from '../../services';
import {TempService} from '../../services/temp.service';

export interface GrantAuthenticationConfig extends AuthenticationConfig {
  clientId: string;
  clientSecret: string;

  authorizationHost?: string;
  authorizationPath: string;

  redirectUri?: string;
}

/**
 * Redirect URLs:
 * https://us-central1-power-my-analytics.cloudfunctions.net/connectors-{}-token
 * https://us-central1-pma-auth-dev.cloudfunctions.net/connectors-{}-token
 * http://127.0.0.1:5000/pma-auth-dev/us-central1/connectors-{}-token
 */
export abstract class ConnectorGrantOAuthProvider<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends GrantAuthenticationConfig = GrantAuthenticationConfig
> extends ConnectorOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.USER_GRANT;

  // Redirect URI for authentication
  public readonly redirectUri: string = this.config.redirectUri || functionsURL + `connectors-${this.type}-token`;

  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: {[key: string]: string} = {
    approval_prompt: 'force',
    prompt: 'select_account',
    auth_type: 'reauthenticate',
  };

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = this.createOAuth2Client(this.config);

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.log(req.cookies.state);
    console.log(req.query.state);

    if (req.query.error) {
      throw new BadRequestError(req.query.error + ' - ' + req.query.error_description);
    }
    if (!req.cookies.state) {
      if (req.query.state) {
        // For people that didn't manage to set cookie
        req.cookies.state = req.query.state;
      } else {
        console.warn('State cookie not set');
        const supportURL =
          'https://support.powermyanalytics.com/portal/kb/articles/error-state-cookie-not-set-or-expired-maybe-you-took-too-long-to-authorize-please-try-again';
        res.send(
          `Note: It seems like you have disabled cookies in your browser. Please see this article for how to enable cookies: <a href="${supportURL}">${supportURL}</a>`
        );
        return;
      }
    }

    // Try to decrypt the organization ID from the state cookie
    const organizationId = decrypt(req.cookies.state.split(':')[0]);

    const snapshot = await organizationsService.organizationRef(organizationId).get();
    if (!snapshot.exists) {
      throw new NotFoundError('organization');
    }

    let extra;
    if (this.oAuthType === OAUTH_TYPES.TWO_STEP) {
      const temp = await TempService.get(req.cookies.state);
      if (temp.exists) {
        extra = temp.data();
        Object.assign(req.query, extra);
      }
    }

    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query.code, 'authorization_code', req);

    const account = await this.createAccount(organizationId, token, extra);

    req.query.organizationId = organizationId;
    req.query.accountId = this.id(account);
    await this.tokenRequestResponse(req, res);
  }

  protected async tokenRequestResponse(req: express.Request, res: express.Response) {
    const autoClose = '<script>if (window.top) { window.top.close() }</script>';
    res.send('Success! You can close this tab.' + autoClose);
  }

  getState(organizationId: string, res: express.Response) {
    // Get state or create if doesn't exists
    const state = encrypt(organizationId) + ':' + uuid();
    console.info('Setting verification state:', state);

    res.cookie('state', state.toString(), {maxAge: 3600 * 1000, sameSite: 'none', secure: true});
    return state;
  }

  async getAuthorizeURL(req: express.Request, res: express.Response) {
    const organizationId = req.query.organizationId as string;
    if (!organizationId) {
      throw new BadRequestError('Missing organization ID');
    }
    const redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: this.getState(organizationId, res),
      ...this.additionalRedirectAuthFields,
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    return redirectUri.replace('http:///', 'http://').replace('https:///', 'https://');
  }

  async redirect(req: express.Request, res: express.Response): Promise<express.Response | void> {
    const redirectUri = await this.getAuthorizeURL(req, res);

    console.info('redirectUri', redirectUri);

    return res.json({uri: redirectUri});
  }

  exportRedirect(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(authMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.title)); // Track Page View
    app.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    app.use(cookieParser()); // Add cookies
    app.get('/', this.redirect.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    const ex: any = super.exports(runTimeOpts);
    ex.redirect = this.exportRedirect(runTimeOpts);

    return ex;
  }

  protected getOauth2Client(code: any, grantType: GRANT_TYPE = 'authorization_code', extra: any = null): OAuth2 {
    return this.OAuth2Client;
  }

  protected getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'authorization_code',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    const details: any = {grant_type: grantType};

    if (!code) {
      throw new ServerError('Code not supplied');
    }

    if (grantType === 'authorization_code') {
      // if (extra.cookies.state !== extra.query.state) {
      //   console.error('State validation failed', extra.query, extra.cookies);
      //   throw new Error('State validation failed');
      // }
      details.redirect_uri = this.redirectUri;
    }

    return this.requestToken(this.getOauth2Client(code, grantType, extra), code, details, grantType);
  }
}
