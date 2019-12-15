import {ProviderAccountDocument} from './account.document';
import {OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {ConfigItem} from './base.connector';
import * as express from 'express';
import {Analytics} from '../../utils/ga/ga';
import * as oauth2 from 'simple-oauth2';
import * as cors from 'cors';
import * as functions from 'firebase-functions';
import {AuthenticationConfig, ConnectorOAuthProvider} from './base.oauth';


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

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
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
