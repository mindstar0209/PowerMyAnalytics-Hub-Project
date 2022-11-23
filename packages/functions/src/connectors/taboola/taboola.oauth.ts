import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {
  ConnectorCredentialsOAuthProvider,
  defaultCredentialsFields,
  OAuthDetailsProvider,
} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {TaboolaAuthenticationConfig, taboolaAuthenticationConfig} from './taboola.config';
import {UnrecoverableError} from '../../utils/errors/errors';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface TaboolaAccount extends ProviderAccountDocument {
  accounts?: Dictionary<string>;
}

export class TaboolaOAuthProvider extends ConnectorCredentialsOAuthProvider<
  TaboolaAccount,
  TaboolaAuthenticationConfig
> {
  title = 'Taboola';
  color = {base: '#004d99', contrast: 'white'};

  credentialsInfo: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'taboolaInstructions',
      displayName: 'Ask your Taboola Account Manager for your Client ID and Client Secret.',
    },
  ];

  providerDetails = new OAuthDetailsProvider(this, this.credentialsInfo.concat(defaultCredentialsFields));

  constructor() {
    super('taboola', taboolaAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    const url = `${this.config.tokenHost}${this.config.tokenPath}?client_id=${code.clientId}&client_secret=${code.clientSecret}`;

    const res = await fetch(url, {
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
      method: 'POST',
    });

    const token = await res.json();

    if ('error' in token) {
      throw new Error(token.error + ' - ' + token.error_description);
    }

    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, otherParams: any = {}) {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Taboola', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        Authorization: 'Bearer ' + token.access_token,
        accept: 'application/json',
      },
    });

    let json;
    if (!res.ok) {
      const text = await res.text();
      try {
        json = JSON.parse(text);
      } catch (e) {
        throw new Error('Unknown error: ' + text);
      }

      console.error(json);
      if ('http_status' in json) {
        const errorMessage = json.http_status + ' - ' + json.message;
        if (json.http_status === 404 && json.message === 'Resource not found') {
          throw new UnrecoverableError(errorMessage);
        }
        throw new Error(errorMessage);
      }
      throw new Error('Unknown error, check log for response');
    } else {
      json = await res.json();
    }

    return json;
  }

  async account(token: oauth2.Token) {
    const account = await this.request('/token-details', token);

    return {
      id: account.account_id,
      name: account.full_name,
      email: account.username,
      photoURL: null,
    };
  }
}
