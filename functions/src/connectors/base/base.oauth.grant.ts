import {ProviderAccountDocument} from './account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {firebaseConfiguration} from '../../config/firebase';
import * as express from 'express';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {Analytics} from '../../utils/ga/ga';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import * as oauth2 from 'simple-oauth2';
import * as crypto from "crypto";
import * as cors from 'cors';
import {authMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../http/middlewares/organization.middleware';
import {RoleAction} from '../../utils/permission/role';
import * as cookieParser from 'cookie-parser';
import * as functions from 'firebase-functions';
import {AuthenticationConfig, ConnectorOAuthProvider} from './base.oauth';
import {OAuth2} from 'oauth';


export interface GrantAuthenticationConfig extends AuthenticationConfig {
  clientId: string;
  clientSecret: string;

  authorizationHost?: string;
  authorizationPath: string;

  redirectUri?: string;
}


export abstract class ConnectorGrantOAuthProvider<T extends ProviderAccountDocument = ProviderAccountDocument, R extends GrantAuthenticationConfig = GrantAuthenticationConfig> extends ConnectorOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.USER_GRANT;

  // Redirect URI for authentication
  public readonly redirectUri: string = this.config.redirectUri || firebaseConfiguration.cloudFunctions + `connectors-${this.type}-token`;

  // We need two clients because both have something different missing
  protected simpleOAuth2Client: oauth2.OAuthClient = this.createSimpleOAuth2Client(this.config);
  protected OAuth2Client: OAuth2 = this.createOAuth2Client(this.config);

  protected getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code', extra: any = null): Promise<oauth2.AccessToken> {
    const details: any = {grant_type: grantType};

    if(grantType === 'authorization_code') {
      if (extra.cookies.state !== extra.query.state) {
        console.error('State validation failed', extra.query);
        throw new Error('State validation failed');
      }
      details.redirect_uri = this.redirectUri;
    }

    return this.requestToken(this.OAuth2Client, code, details, grantType);
  }

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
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
    const ex: any = super.exports();
    ex.redirect = this.exportRedirect();

    return ex;
  }
}
