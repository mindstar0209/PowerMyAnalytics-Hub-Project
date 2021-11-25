import {Auth, oAuth2Config} from './base.auth';
import {GRANT_TYPE, OAUTH_TYPES} from '@pma/shared/interfaces/oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as oauth2 from 'simple-oauth2';
import {OAuth2} from 'oauth';
import {functions, functionsURL} from '@pma-functions/core/src/firebase';
// @ts-ignore
import {v4 as uuid} from 'uuid';
import * as express from 'express';
import * as cors from 'cors';
import {BadRequestError} from '@pma-functions/core/src/errors';
import {decrypt, encrypt} from '../../../../../../functions/src/utils/encryption/encryption';
import {ProviderAccountDocument} from '../../../../../../functions/src/connectors/base/account.document';
import {organizationsService} from '../../../../../../functions/src/services';
import {NotFoundError, ServerError} from '../../../../../../functions/src/utils/errors/errors';
import {TempService} from '../../../../../../functions/src/services/temp.service';
import {pageViewMiddleware} from '../../../../../../functions/src/http/middlewares/pageview.middleware';
import {errorMiddleware} from '../../../../../../functions/src/http/middlewares/error.middleware';
import * as cookieParser from 'cookie-parser';
import {authMiddleware} from '../../../../../../functions/src/http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../../../../../functions/src/http/middlewares/organization.middleware';
import {RoleAction} from '../../../../../../functions/src/utils/permission/role';
import * as core from 'express-serve-static-core';


/**
 * Redirect URLs:
 * https://us-central1-power-my-analytics.cloudfunctions.net/connectors-{}/auth/token
 * https://us-central1-pma-auth-dev.cloudfunctions.net/connectors-{}/auth/token
 * http://127.0.0.1:5000/pma-auth-dev/us-central1/connectors-{}/auth/token
 */
export abstract class UserGrantAuth<T extends ProviderAccountDocument = ProviderAccountDocument> extends Auth<T, oAuth2Config> {
  readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = this.createOAuth2Client(this.config);

  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: Dictionary<string> = {
    approval_prompt: 'force',
    prompt: 'select_account',
    auth_type: 'reauthenticate'
  };


  // Redirect URI for authentication
  get redirectUri(): string {
    return this.config.redirectUri || `${functionsURL}connectors-${this.type}-token`;
  }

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

    const snapshot = await organizationsService.organizationRef(organizationId).get();
    if (!snapshot.exists) {
      throw new NotFoundError('organization');
    }

    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query.code, 'authorization_code', req);

    let extra;
    if (this.oAuthType === OAUTH_TYPES.TWO_STEP) {
      const temp = await TempService.get(req.cookies.state);
      if (temp.exists) {
        extra = temp.data();
      }
    }

    await this.createAccount(organizationId, token, extra);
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

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response) {
    const redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: this.getState(organizationId, res),
      ...this.additionalRedirectAuthFields
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    return redirectUri
      .replace('http:///', 'http://')
      .replace('https:///', 'https://');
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

  async redirect(req: express.Request, res: express.Response): Promise<express.Response> {
    const organizationId = req.query.organizationId as string;
    if (!organizationId) {
      throw new BadRequestError('Missing organization ID');
    }

    const authorizeURL = await this.authorizeURL(organizationId, req, res);
    console.info('authorizeURL', authorizeURL);

    return res.json({uri: authorizeURL});
  }

  exportEndpoints(app: core.Express) {
    app.get('/redirect', [
      authMiddleware,
      organizationMiddleware,
      pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.type),
      permissionMiddleware(RoleAction.AddAccount),
      cookieParser(),
    ], this.redirect.bind(this));

    app.get('/token', [
      pageViewMiddleware(this.type, 'token', 'Token ' + this.type),
      cookieParser(),
    ], this.tokenRequest.bind(this));
  }

  exports() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests

    this.exportEndpoints(app);

    app.use(errorMiddleware); // Handle errors

    return functions.https.onRequest(app as any); // TODO remove any
  }
}


