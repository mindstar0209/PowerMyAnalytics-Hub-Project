import * as express from 'express';
import * as oauth2 from 'simple-oauth2';
import {ConfigItem} from '@pma/shared/types/connector';
import {Auth, oAuth2Config} from './base.auth';
import {GRANT_TYPE, OAUTH_TYPES} from '@pma/shared/interfaces/oauth';
import {ProviderAccountDocument} from '../account.document';
import * as core from 'express-serve-static-core';
import {pageViewMiddleware} from '../../../../../../functions/src/http/middlewares/pageview.middleware';
import * as cors from 'cors';
import {authMiddleware} from '../../../../../../functions/src/http/middlewares/auth.middleware';
import {organizationMiddleware, permissionMiddleware} from '../../../../../../functions/src/http/middlewares/organization.middleware';
import {RoleAction} from '../../../../../../functions/src/utils/permission/role';
import * as cookieParser from 'cookie-parser';
import {errorMiddleware} from '../../../../../../functions/src/http/middlewares/error.middleware';
import {functions} from '@pma-functions/core/src/firebase';


export const defaultCredentialsFields: ConfigItem[] = [
  {
    type: 'TEXTINPUT',
    name: 'clientId',
    displayName: 'Client ID',
    helpText: 'Your Client ID'
  }, {
    type: 'TEXTINPUT',
    name: 'clientSecret',
    displayName: 'Client Secret',
    helpText: 'Your Client Secret'
  }
];


export class AuthDetails {
  constructor(private type: string, private credentialsFields: ConfigItem[] = defaultCredentialsFields) {
  }

  credentialsFieldsRequest(req: express.Request, res: express.Response) {
    res.json(this.credentialsFields);
  }

  exportEndpoints(app: core.Express) {
    app.get('/', [
      pageViewMiddleware(this.type + '/fields', 'fields', 'Fields ' + this.type)
    ], this.credentialsFieldsRequest.bind(this));
  }
}

export abstract class ClientCredentialsAuth<T extends ProviderAccountDocument = ProviderAccountDocument> extends Auth<T> {
  oAuthType = OAUTH_TYPES.CLIENT_CREDENTIALS;

  authDetails: AuthDetails = new AuthDetails(this.type, defaultCredentialsFields.concat([{
    type: 'TEXTINPUT',
    name: 'name',
    displayName: 'Name',
    helpText: 'Give account a nickname'
  }]));

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    // Get access token
    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query);

    await this.createAccount(req.query.organizationId as string, token);
    res.status(201).send('');
  }


  protected getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    const details: any = {grant_type: grantType};

    if (this.oAuthScope) {
      details.scope = this.oAuthScope;
    }

    // Create a new client for these clientId and clientSecret
    const config: oAuth2Config = Object.assign({}, this.config, {
      clientId: code.clientId,
      clientSecret: code.clientSecret,
      authorizationPath: ''
    });
    const client = this.createOAuth2Client(config);

    return this.requestToken(client, code, details, grantType);
  }

  exports() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests

    this.authDetails.exportEndpoints(app);

    app.get('/token', [
      pageViewMiddleware(this.type, 'token', 'Token ' + this.type),
      cookieParser(),
      app.use(authMiddleware),
      app.use(organizationMiddleware),
      app.use(permissionMiddleware(RoleAction.AddAccount)),
    ], this.tokenRequest.bind(this));

    app.use(errorMiddleware); // Handle errors

    return functions.https.onRequest(app);
  }
}
