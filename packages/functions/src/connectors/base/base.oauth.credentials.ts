import {ProviderAccountDocument} from './account.document';
import {GRANT_TYPE, OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import * as express from 'express';
import * as oauth2 from 'simple-oauth2';
import * as cors from 'cors';
import * as functions from 'firebase-functions';
import {AuthenticationConfig, ConnectorOAuthProvider, oAuth2Config} from './base.oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';

export type CredentialsAuthenticationConfig = AuthenticationConfig;

export const defaultCredentialsFields: ConfigItem[] = [
  {
    type: 'TEXTINPUT',
    name: 'clientId',
    displayName: 'Client ID',
    helpText: 'Your Client ID',
  },
  {
    type: 'TEXTINPUT',
    name: 'clientSecret',
    displayName: 'Client Secret',
    helpText: 'Your Client Secret',
  },
];

export abstract class ConnectorCredentialsOAuthProvider<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends CredentialsAuthenticationConfig = CredentialsAuthenticationConfig
> extends ConnectorOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.CLIENT_CREDENTIALS;

  providerDetails: OAuthDetailsProvider = new OAuthDetailsProvider(
    this,
    defaultCredentialsFields.concat([
      {
        type: 'TEXTINPUT',
        name: 'name',
        displayName: 'Name',
        helpText: 'Give account a nickname',
      },
    ])
  );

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
      authorizationPath: '',
    });
    const client = this.createOAuth2Client(config);

    return this.requestToken(client, code, details, grantType);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    return {
      ...super.exports(runTimeOpts),
      ...this.providerDetails.exports(runTimeOpts),
    };
  }
}

export class OAuthDetailsProvider {
  constructor(
    private oAuthProvider: ConnectorOAuthProvider,
    private credentialsFields: ConfigItem[] = defaultCredentialsFields
  ) {}

  credentialsFieldsRequest(req: express.Request, res: express.Response) {
    res.json(this.credentialsFields);
  }

  exportFields(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(pageViewMiddleware(this.oAuthProvider.type + '/fields', 'fields', 'Fields ' + this.oAuthProvider.title)); // Track Page View
    app.get('/', this.credentialsFieldsRequest.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions) {
    return {fields: this.exportFields(runTimeOpts)};
  }
}
