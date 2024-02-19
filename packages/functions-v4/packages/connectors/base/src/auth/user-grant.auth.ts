import {Auth, oAuth2Config} from './base.auth';
import {GRANT_TYPE, OAUTH_TYPES} from '@pma/shared/interfaces/oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as oauth2 from 'simple-oauth2';
import {OAuth2} from 'oauth';
import {v4 as uuid} from 'uuid';
import express from 'express';
import cors from 'cors';
import {organizationsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {TempService} from '@pma-functions/core/src/services/temp/temp.service';
import cookieParser from 'cookie-parser';
import * as core from 'express-serve-static-core';
import {decrypt, encrypt} from '@pma-functions/encryption/src/encryption';
import {authMiddleware} from '@pma-functions/http/src/auth.middleware';
import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';
import {errorMiddleware} from '@pma-functions/http/src/error.middleware';
import {ProviderAccountDocument} from '../account.document';
import * as functions from 'firebase-functions';
import {functionsURL} from '@pma-functions/core/src/constants';

/**
 * Redirect URLs:
 * https://us-central1-power-my-analytics.cloudfunctions.net/connectors-{}/auth/token
 * https://us-central1-pma-auth-dev.cloudfunctions.net/connectors-{}/auth/token
 * http://127.0.0.1:5000/pma-auth-dev/us-central1/connectors-{}/auth/token
 */
export abstract class UserGrantAuth<T extends ProviderAccountDocument = ProviderAccountDocument> extends Auth<
  T,
  oAuth2Config
> {
  readonly oAuthType: OAUTH_TYPES = OAUTH_TYPES.USER_GRANT;

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = this.createOAuth2Client(this.config);

  // Some connectors need additional fields for redirect
  protected additionalRedirectAuthFields: Dictionary<string> = {
    approval_prompt: 'force',
    prompt: 'select_account',
    auth_type: 'reauthenticate',
  };

  // Redirect URI for authentication
  get redirectUri(): string {
    return this.config.redirectUri || `${functionsURL}connectors-${this.type}-token`;
  }

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.log(req.cookies.state);
    console.log(req.query.state);

    if (req.query.error) {
      throw new httpErrors.BadRequest(req.query.error + ' - ' + req.query.error_description);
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

    await organizationsService.get(organizationId); // Make sure the organization exists
    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query.code, 'authorization_code', req);

    let extra;
    if (this.oAuthType === OAUTH_TYPES.TWO_STEP) {
      const temp = await TempService.get(req.cookies.state);
      if (temp.exists) {
        extra = temp.data();
      }
    }

    await this.createAccount(organizationId, token, extra);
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

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response) {
    const redirectUri = this.simpleOAuth2Client.authorizationCode.authorizeURL({
      redirect_uri: this.redirectUri,
      scope: this.oAuthScope || '',
      state: this.getState(organizationId, res),
      ...this.additionalRedirectAuthFields,
    });

    // The simple-oauth2 Library has a bug, might add three slashes which fails on safari
    return redirectUri.replace('http:///', 'http://').replace('https:///', 'https://');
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
      throw new httpErrors.InternalServerError('Code not supplied');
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

  async redirect(req: express.Request, res: express.Response): Promise<express.Response> {
    const organizationId = req.query.organizationId as string;
    if (!organizationId) {
      throw new httpErrors.BadRequest('Missing organization ID');
    }

    const authorizeURL = await this.authorizeURL(organizationId, req, res);
    console.info('authorizeURL', authorizeURL);

    return res.json({uri: authorizeURL});
  }

  exportEndpoints(app: core.Express) {
    app.get(
      '/redirect',
      [
        authMiddleware(this.auth!, this.firestore!),
        organizationMiddleware,
        pageViewMiddleware(this.type, 'redirect', 'Redirect ' + this.type),
        cookieParser(),
      ],
      this.redirect.bind(this)
    );

    app.get(
      '/token',
      [pageViewMiddleware(this.type, 'token', 'Token ' + this.type), cookieParser()],
      this.tokenRequest.bind(this)
    );
  }

  exports() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests

    this.exportEndpoints(app);

    app.use(errorMiddleware); // Handle errors

    return functions.https.onRequest(app as any); // TODO remove any
  }
}
