import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {ConfigItem} from '../../../../shared/types/connector';
import uuid = require('uuid');
import {perfectAudienceAuthenticationConfig, PerfectAudienceAuthenticationConfig} from './perfectaudience.config';
import {PerfectAudienceSite} from './perfectaudience.connector';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {AuthorizationError} from '../../utils/errors/errors';

export interface PerfectAudienceAccount extends ProviderAccountDocument {
  sites?: PerfectAudienceSite[];
}

export class PerfectAudienceOAuthProvider extends ConnectorCredentialsOAuthProvider<PerfectAudienceAccount, PerfectAudienceAuthenticationConfig> {
  title = 'Perfect Audience';
  color = {base: '#696969', contrast: 'white'};

  credentialsFields: ConfigItem[] = [
    {
      type: 'TEXTINPUT',
      name: 'clientId',
      displayName: 'Email',
      helpText: 'Your Email'
    }, {
      type: 'TEXTINPUT',
      name: 'clientSecret',
      displayName: 'Password',
      helpText: 'Your Password'
    }
  ];

  constructor() {
    super('perfectaudience', perfectAudienceAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    if (code.clientSecret) {  // is first login or refresh token
      console.info('clientSecret', code.clientSecret);
    } else {
      console.info('encryptedClientSecret', code.encryptedClientSecret);
      code.clientSecret = decrypt(code.encryptedClientSecret);
    }

    const url = this.config.tokenHost + this.config.tokenPath;

    const headers = {
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      email: code.clientId,
      password: code.clientSecret
    };

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    console.info('get token', url, headers, formBody);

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
      clientId: code.clientId,
      encryptedClientSecret: code.encryptedClientSecret ? code.encryptedClientSecret : encrypt(code.clientSecret)
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, other_params: any = {}) {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting PerfectAudience', url, token.access_token, other_params);

    const res = await fetch(url, {
      headers: {
        'authorization': token.access_token
      }
    });

    const json = await res.json();

    if ('error_code' in json) {
      console.error(json);
      if (json.error_code === 'INVALID_CREDENTIALS') {
        throw new AuthorizationError(`Invalid Credentials. Please reconnect in ${this.redirectUri}`); // TODO
      }
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    return json;
  }

  async account(token: oauth2.Token) {
    const email = token.credentials.clientId;
    return {
      id: email,
      name: email,
      email,
      photoURL: null
    }
  }
}
