import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '@pma/shared/lib/interfaces/oauth';
import {perfectAudienceAuthenticationConfig, PerfectAudienceAuthenticationConfig} from './perfectaudience.config';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {AuthorizationError} from '../../utils/errors/errors';
import {DataResponse} from '../base/data-response/data-response';
import {PerfectAudienceSubAccount} from './perfectaudience.connector';

export interface PerfectAudienceAccount extends ProviderAccountDocument {
  sites?: PerfectAudienceSubAccount[];
}

export class PerfectAudienceOAuthProvider extends ConnectorCredentialsOAuthProvider<PerfectAudienceAccount, PerfectAudienceAuthenticationConfig> {
  title = 'Perfect Audience';
  color = {base: '#696969', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'perfectaudienceInstructions',
      displayName: 'Obtain your API Token',
      options: [
        {label: 'Use your Perfect Audience email and password as an input.', value: ''}
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'email',
      displayName: 'Email',
      helpText: 'Your Email'
    }, {
      type: 'TEXTINPUT',
      name: 'password',
      displayName: 'Password',
      helpText: 'Your Password'
    }
  ]);

  constructor() {
    super('perfectaudience', perfectAudienceAuthenticationConfig);
  }

  get authenticationInterfaceUrl(): string {
    return 'https://hub.powermyanalytics.com/organizations?provider=' + this.type;
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('email', code.email);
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
  get authenticationInterfaceUrl(): string {
    return 'https://hub.powermyanalytics.com/organizations?provider=' + this.type;
  }
  async request(path: string, token: oauth2.Token, other_params: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting PerfectAudience', url, token.access_token, other_params);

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

  async account(token: oauth2.Token) {
    const email = token.credentials.email;
    return {
      id: email,
      name: email,
      email,
      photoURL: null
    };
  }
}
