import * as oauth2 from 'simple-oauth2';
import * as mysql from 'mysql';
import * as mssql from 'mssql';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import md5 = require('js-md5');

export interface SQLAccount extends ProviderAccountDocument {
  serverType: 'MYSQL' | 'MSSQL';
}

export class SQLOAuthProvider extends ConnectorCredentialsOAuthProvider<SQLAccount> {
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
      name: 'serverType',
      displayName: 'Type',
      helpText: 'Select the type of your SQL server',
      options: ['MYSQL', 'MSSQL'].map(o => ({label: o, value: o}))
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
      helpText: 'Default 3306 for MYSQL, 1433 for MSSQL'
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
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give your SQL server a nickname'
    }
  ]);

  constructor() {
    super('sql', {} as any);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    const password = encrypt(code.password);
    const token = {
      serverType: code.serverType,
      host: code.host,
      port: code.port,
      user: code.user,
      password: password,
      name: code.name
    };
    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async connect(token: oauth2.Token) {
    switch (token.type) {
      case 'MYSQL':
        return mysql.createConnection({
          host: token.host,
          port: token.port,
          user: token.user,
          password: decrypt(token.password),
        });
      case 'MSSQL':
        return mssql.connect({
          server: `${token.host},${token.port}`,
          user: token.user,
          password: decrypt(token.password),
        });
    }
  }

  async account(token: oauth2.Token) {
    // connect to validate keys
    await this.connect(token);

    const id = md5(token.host + token.user + token.port);

    return {
      id,
      name: `${token.name} (${token.host})`,
      email: null,
      photoURL: null,
      serverType: token.serverType
    };
  }
}
