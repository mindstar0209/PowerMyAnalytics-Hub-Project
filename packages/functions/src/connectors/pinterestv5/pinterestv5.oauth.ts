import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {pinterestV5AuthenticationConfig, PinterestV5AuthenticationConfig} from './pinterestv5.config';

export type PinterestV5Account = ProviderAccountDocument;

export class PinterestV5OAuthProvider extends ConnectorGrantOAuthProvider<PinterestV5Account, PinterestV5AuthenticationConfig> {
  title = 'Pinterest Analytics';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterestv5', pinterestV5AuthenticationConfig);
  }

  async request(path: string, token: Token, other_params: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Pinterest Analytics', url, token, other_params);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if (!res.ok) {
      console.error('json', json);
      console.error('res headers', res.headers);
      throw new Error(json.code + ': ' + json.message);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const accountReq = await this.request('user_account', token);
    const account = accountReq.data;

    return {
      id: account.username,
      name: account.username,
      email: null,
      photoURL: account.profile_image,
    };
  }
}
