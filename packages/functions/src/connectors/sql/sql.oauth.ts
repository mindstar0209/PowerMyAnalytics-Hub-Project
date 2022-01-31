import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {AuthorizationError} from '../../utils/errors/errors';
import {DataResponse} from '../base/data-response/data-response';
import {sqlAuthenticationConfig, SQLAuthenticationConfig} from './sql.config';

export type SQLAccount = ProviderAccountDocument;

export class SQLOAuthProvider extends ConnectorCredentialsOAuthProvider<SQLAccount, SQLAuthenticationConfig> {
  title = 'SQL';
  color = {base: '#0078D4', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'sqlInstructions',
      displayName: 'Connect your SQL Server',
      options: []
    },
    {
      type: 'SELECT_SINGLE',
      name: 'type',
      displayName: 'Type',
      helpText: 'Select the type of your SQL server',
      options: ['MYSQL'].map(o => ({label: o, value: o})) // TODO add support for MSSQL
    },
    {
      type: 'TEXTINPUT',
      name: 'host',
      displayName: 'Host (IP/Domain)',
      helpText: 'Your SQL server Host, could be IP or Host name'
    },
    {
      type: 'TEXTINPUT',
      name: 'port',
      displayName: 'Port',
      helpText: 'Default 3306 for MYSQL' // TODO add ", 1433 for MSSQL"
    },
    {
      type: 'TEXTINPUT',
      name: 'user',
      displayName: 'Username',
      helpText: 'Your Username'
    },
    {
      type: 'TEXTINPUT',
      name: 'password',
      displayName: 'Password',
      helpText: 'Your Password'
    }
  ]);

  constructor() {
    super('sql', sqlAuthenticationConfig);
  }

  // TODO function that return a client by tyoe (MySQL or MSSQL)

  // TODO make connection
  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);
    if (code.password) {  // is first login or refresh token
      console.info('password', code.password);
    } else {
      console.info('encryptedPassword', code.encryptedPassword);
      code.password = decrypt(code.encryptedPassword);
    }

    const url = this.config.tokenHost + this.config.tokenPath;

    const headers = {
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      email: code.email,
      password: code.password
    };

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST'
    });

    const json = await res.json();
    if ('error_code' in json) {
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    const token: any = {
      access_token: json.token
    };

    token.expires_in = 7200; // 2 hours
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = {
      email: code.email,
      encryptedPassword: code.encryptedPassword ? code.encryptedPassword : encrypt(code.password)
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  // TODO handle case of losing db access (Authorization error  "... Please reconnect in ${this.authenticationInterfaceUrl}"
  get authenticationInterfaceUrl(): string {
    return 'https://hub.powermyanalytics.com/organizations?provider=' + this.type;
  }

  // TODO query db
  async request(path: string, token: oauth2.Token, other_params: any = {}): Promise<DataResponse> {
    const url = path + '?' + new URLSearchParams(other_params);

    console.info('requesting SQL', url, token.access_token, other_params);

    const res = await fetch(url, {
      headers: {
        'authorization': token.access_token,
        'accept': 'application/json'
      }
    });

    const json = await res.json();

    if ('error_code' in json) {
      console.error(json);
      if (json.error_code === 'INVALID_CREDENTIALS') {
        throw new AuthorizationError(`Invalid Credentials. Please reconnect in ${this.authenticationInterfaceUrl}`);
      }
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    return new DataResponse(json);
  }

  async account(token: oauth2.Token) { // TODO account
    const email = token.credentials.email;
    return {
      id: email,
      name: email,
      email,
      photoURL: null
    };
  }
}
