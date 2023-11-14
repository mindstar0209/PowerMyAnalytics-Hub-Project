import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';

import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {Readable} from 'stream';

const ftp = require('basic-ftp');
const md5 = require('js-md5');
const Sftp = require('ssh2-sftp-client');

export type FTPAccount = ProviderAccountDocument;

class FTPClient extends ftp.Client {
  constructor() {
    super();
  }

  async uploadFrom(data: string, dest: string) {
    const stream = new Readable();
    stream.push(data);
    stream.push(null);
    await super.uploadFrom(stream, dest);
  }
}

class SFTPClient {
  client: any;
  wd = '';
  constructor(_client: any) {
    this.client = _client;
  }

  // This method will create the folder in the remote directory if it doesn't exist, will do nothing if exists.
  // ensure that this behaviour is acceptable for your use case;
  async ensureDir(remoteDir: string) {
    try {
      this.wd = remoteDir;
      return this.client.mkdir(remoteDir, true);
    } catch (e) {
      console.error(e);
      throw e;
    }
  }

  async clearWorkingDir() {
    // do nothing.
  }

  async uploadFrom(data: string, dest: string) {
    return new Promise((resolve, reject) => {
      try {
        console.log('uploading', `${this.wd}/${dest}`);
        const stream = this.client.createWriteStream(`${this.wd}/${dest}`);
        stream.on('close', () => {
          console.log('upload complete');
          resolve(null);
        });
        stream.on('error', (e: any) => {
          reject(e);
        });
        stream.write(data);
        stream.end();
      } catch (e) {
        reject(e);
      }
    });
  }
}
export class FTPOAuthProvider extends ConnectorCredentialsOAuthProvider<FTPAccount> {
  title = 'FTP';
  color = {base: '#ff0000', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'ftpInstructions',
      displayName: 'Connect your FTP Server',
      options: [{label: 'PMA interacts with your FTP Server from the IP: 35.188.118.242', value: ''}],
    },
    {
      type: 'SELECT_SINGLE',
      name: 'ftpType',
      displayName: 'FTP Type',
      helpText: 'Select the type of the FTP Server',
      options: [
        {
          label: `FTP`,
          value: 'ftp',
        },
        {
          label: `SFTP`,
          value: 'sftp',
        },
      ],
    },

    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Server Name',
      helpText: 'Name Your Server',
    },
    {
      type: 'TEXTINPUT',
      name: 'host',
      displayName: 'Host',
      helpText: 'IP address or URL',
    },
    {
      type: 'TEXTINPUT',
      name: 'user',
      displayName: 'Username',
      helpText: 'Your FTP Login username',
    },
    {
      type: 'TEXTINPUT',
      name: 'password',
      displayName: 'Password',
      helpText: 'Your FTP Login password',
    },
  ]);

  constructor() {
    super('ftp', {} as any);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    const password = encrypt(code.password);
    const token = {ftpType: code.ftpType, host: code.host, user: code.user, password: password, name: code.name};
    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async connect(token: oauth2.Token) {
    if (token.ftpType === 'sftp') {
      return this.connectSftp(token);
    } else {
      return this.connectFtp(token);
    }
  }

  async connectSftp(token: oauth2.Token) {
    const client = new Sftp();
    console.log('SFTP connect:', token.host, token.user);
    const [host, port] = token.host.split(':');
    const password = decrypt(token.password);
    try {
      const connection = await client.connect({
        host: host,
        port: port ?? '22',
        username: token.user,
        password,
      });
      return new SFTPClient(connection);
    } catch (e) {
      console.log('SFTP connect error:', e);
      throw e;
    }
  }

  async connectFtp(token: oauth2.Token) {
    const client = new FTPClient();
    // client.ftp.verbose = true
    console.log('FTP connect:', token.host, token.user);
    await client.access({
      host: token.host,
      user: token.user,
      password: decrypt(token.password),

      secure: true,
      secureOptions: {rejectUnauthorized: false},
    });

    return client;
  }

  async account(token: oauth2.Token) {
    // connect to validate keys
    await this.connect(token);

    const id = md5(token.host + token.user);

    return {
      id,
      name: `${token.name} (${token.host})`,
      email: null,
      photoURL: null,
    };
  }
}
