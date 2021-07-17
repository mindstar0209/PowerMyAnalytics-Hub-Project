import {Auth, oAuth2Config} from './base.auth';
import {ProviderAccountDocument} from '../../../../../../connectors/base/account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../../../../../shared/interfaces/oauth';
import {functionsURL} from '../../../../../../firebase';
import {Dictionary} from '../../../../../../../../shared/interfaces/dictionary.interface';
import * as oauth2 from 'simple-oauth2';
import {OAuth2} from 'oauth';
import * as express from 'express';
import {BadRequestError, NotFoundError, ServerError} from '../../../../../../utils/errors/errors';
import {decrypt, encrypt} from '../../../../../../utils/encryption/encryption';
import {OrganizationsService} from '../../../../../../services/organizations/organizations.service';
import {authMiddleware} from '../../../../../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../../../../../http/middlewares/organization.middleware';
import {pageViewMiddleware} from '../../../../../../http/middlewares/pageview.middleware';
import {RoleAction} from '../../../../../../utils/permission/role';
import {errorMiddleware} from '../../../../../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as uuid from 'uuid';
import * as cors from 'cors';
import * as cookieParser from 'cookie-parser';


/**
 * Redirect URLs:
 * https://us-central1-power-my-analytics.cloudfunctions.net/connectors-{}-token
 * https://us-central1-pma-auth-dev.cloudfunctions.net/connectors-{}-token
 * http://127.0.0.1:5000/pma-auth-dev/us-central1/connectors-{}-token
 */

export class UserGrantAuth<T extends ProviderAccountDocument = ProviderAccountDocument, R extends oAuth2Config = oAuth2Config> extends Auth<T, R> {
  readonly oAuthType = OAUTH_TYPES.USER_GRANT;

  // Redirect URI for authentication
  readonly redirectUri: string = this.config.redirectUri || `${functionsURL}connectors-${this.provider.type}-token`;

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = this.createOAuth2Client(this.config);

  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: Dictionary<string> = {
    approval_prompt: 'force',
    prompt: 'select_account',
    auth_type: 'reauthenticate'
  };

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.log(req.cookies.state);
    console.log(req.query.state);

    if (req.query.error) {
      throw new BadRequestError(req.query.error + ' - ' + req.query.error_description);
    }
    if (!req.cookies.state) {
      if (req.query.state) { // For people that didn't manage to set cookie
        req.cookies.state = req.query.state;
      } else {
        console.warn('State cookie not set');
        const supportURL = 'https://support.powermyanalytics.com/portal/kb/articles/error-state-cookie-not-set-or-expired-maybe-you-took-too-long-to-authorize-please-try-again';
        res.send(`Note: It seems like you have disabled cookies in your browser. Please see this article for how to enable cookies: <a href="${supportURL}">${supportURL}</a>`);
        return;
      }
    }

    // Try to decrypt the organization ID from the state cookie
    const organizationId = decrypt(req.cookies.state.split(':')[0]);

    const snapshot = await OrganizationsService.organizationRef(organizationId).get();
    if (!snapshot.exists) {
      throw new NotFoundError('organization');
    }

    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query.code, 'authorization_code', req);

    await this.createAccount(organizationId, token);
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

  async redirect(req: express.Request, res: express.Response): Promise<express.Response> {
    const organizationId = req.query.organizationId as string;
    if (!organizationId) {
      throw new BadRequestError('Missing organization ID');
    }
    let redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: this.getState(organizationId, res),
      ...this.additionalRedirectAuthFields
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    redirectUri = redirectUri.replace('http:///', 'http://').replace('https:///', 'https://');

    console.info('redirectUri', redirectUri);

    return res.json({uri: redirectUri});
  }

  protected getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code', extra: any = null): Promise<oauth2.AccessToken> {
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

    return this.requestToken(this.OAuth2Client, code, details, grantType);
  }

  exportRedirect() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(authMiddleware); // Add authorization
    app.use(organizationMiddleware); // Validate organization
    app.use(pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.provider.metadata.title)); // Track Page View
    app.use(permissionMiddleware(RoleAction.AddAccount)); // Validate permission
    app.use(cookieParser()); // Add cookies
    app.get('/', this.redirect.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exports() {
    const ex: any = super.exports();
    ex.redirect = this.exportRedirect();

    return ex;
  }
}
