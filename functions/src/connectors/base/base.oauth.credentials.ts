import {ProviderAccountDocument} from './account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import * as express from 'express';
import {Analytics} from '../../utils/ga/ga';
import * as oauth2 from 'simple-oauth2';
import * as cors from 'cors';
import * as functions from 'firebase-functions';
import {AuthenticationConfig, ConnectorOAuthProvider, oAuth2Config} from './base.oauth';
import {ConfigItem} from '../../../../shared/types/connector';


export interface CredentialsAuthenticationConfig extends AuthenticationConfig {
}


export abstract class ConnectorCredentialsOAuthProvider<T extends ProviderAccountDocument = ProviderAccountDocument, R extends CredentialsAuthenticationConfig = CredentialsAuthenticationConfig> extends ConnectorOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.CLIENT_CREDENTIALS;

  credentialsFields: ConfigItem[] = [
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

  credentialsFieldsRequest(req: express.Request, res: express.Response) {
    res.json(this.credentialsFields);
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

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    console.info('User', req.uid, 'Organization', req.query.organizationId);

    await Analytics.pageView(req.uid, req.query.organizationId, {
      path: this.type + '/token',
      title: 'Token ' + this.type
    });

    // Get access token
    const {token}: oauth2.AccessToken = await this.getAccessToken(req.query);

    try {
      await this.createAccount(req.query.organizationId, token);
      res.status(201);
    } catch (e) {
      await Analytics.error(req.uid, req.query.organizationId, this.type, e.message);
      console.error(e);
      res.status(500).json({message: e.message});
    }
  }

  exportFields() {
    const fieldsApp = express();
    fieldsApp.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    fieldsApp.get('/', this.credentialsFieldsRequest.bind(this));
    return functions.https.onRequest(fieldsApp)
  }


  exports() {
    const ex: any = super.exports();
    ex.fields = this.exportFields();

    return ex;
  }
}
