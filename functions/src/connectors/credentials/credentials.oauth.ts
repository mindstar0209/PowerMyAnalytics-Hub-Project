import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider, defaultCredentialsFields} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {credentialsInputAuthenticationConfig, CredentialsInputAuthenticationConfig} from './credentials.config';

export type CredentialsInputAccount = ProviderAccountDocument;

export class CredentialsInputOAuthProvider extends ConnectorCredentialsOAuthProvider<CredentialsInputAccount, CredentialsInputAuthenticationConfig> {
  title = 'Credentials Input';
  color = {base: '#52527a', contrast: 'white'};

  credentialsFields: ConfigItem[] = defaultCredentialsFields.concat([
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname'
    }
  ]);

  constructor() {
    super('credentialsinput', credentialsInputAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    const token = {
      client_id: code.clientId,
      client_secret: code.clientSecret,
      name: code.name
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: oauth2.Token) {
    return {
      id: token.client_id,
      name: token.name,
      email: null,
      photoURL: null
    };
  }
}
