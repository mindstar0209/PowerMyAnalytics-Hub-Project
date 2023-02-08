import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {OutbrainAccount} from '../outbrain.account';
import {OutbrainAPIClient} from '../api/outbrain.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {base64encode} from '@pma/functions/lib/src/utils/base64/base64';
import fetch from 'node-fetch';
import {dayTime} from '@pma/shared/utils/date/date';
import {decrypt, encrypt} from '@pma-functions/encryption/src/encryption';

const outbrainCradentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'outbrainInstructions',
    displayName: 'Obtain your API Token',
    options: [
      {label: 'For using Outbrain API register for the beta plan.', value: ''},
      {
        label: 'Registration link',
        value: 'http://developer.outbrain.com/amplify-api/register-for-private-beta-plan/',
      },
      {
        label:
          "Then try to generate token via web interface using email and password (If you can't see Amplify API Token form, this means that your email doesn't have access to the Amplify API).",
        value: '',
      },
      {
        label: 'Generating token link',
        value: 'http://developer.outbrain.com/amplify-api/register-for-private-beta-plan/',
      },
      {label: "Be careful, every user have only 2 attempts to connect every hour (Outbrain's limit).", value: ''},
      {label: 'Use your Outbrain email and password as an input.', value: ''},
    ],
  },
  {
    type: 'TEXTINPUT',
    name: 'email',
    displayName: 'Email',
    helpText: 'Your Email',
  },
  {
    type: 'TEXTINPUT',
    name: 'password',
    displayName: 'Password',
    helpText: 'Your Password',
  },
];

export class OutbrainAuth extends ClientCredentialsAuth<OutbrainAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, outbrainCradentialFields);

  constructor() {
    super('outbrain', {
      tokenHost: 'https://api.outbrain.com/amplify/v0.1/',
      tokenPath: 'login',
    });
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('email', code.email);
    if (code.password) {
      // is first login or refresh token
      console.info('password', code.password);
    } else {
      console.info('encryptedClientSecret', code.encryptedPassword);
      code.password = decrypt(code.encryptedPassword);
    }

    const reqUrl = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(code.email + ':' + code.password);

    const headers = {
      Authorization: 'Basic ' + authorization,
    };

    const res = await fetch(reqUrl, {
      headers,
    });

    const json = await res.json();

    if ('message' in json) {
      throw new Error(json.message);
    }

    const token: any = {
      access_token: json['OB-TOKEN-V1'],
    };

    token.expires_in = (20 * dayTime) / 1000; // token expire after 30 days
    token.expires_at = new Date(Date.now() + 20 * dayTime);
    token.credentials = {
      email: code.email,
      encryptedPassword: code.encryptedPassword ? code.encryptedPassword : encrypt(code.password),
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<OutbrainAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new OutbrainAPIClient(account as OutbrainAccount);
  }

  async account(token: Token) {
    const email = token.credentials.email;
    return {
      id: email,
      name: email,
      email: null,
      photoURL: null,
    };
  }
}
