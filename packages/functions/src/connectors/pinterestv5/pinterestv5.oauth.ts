import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {pinterestV5AuthenticationConfig, PinterestV5AuthenticationConfig} from './pinterestv5.config';
import {PinterestV5SubAccount} from './pinterestv5_analytics.connector';

export interface PinterestV5Account extends ProviderAccountDocument {
  adAccounts?: PinterestV5SubAccount[];
}

export class PinterestV5OAuthProvider extends ConnectorGrantOAuthProvider<
  PinterestV5Account,
  PinterestV5AuthenticationConfig
> {
  title = 'Pinterest Analytics';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterestv5', pinterestV5AuthenticationConfig);
  }

  async requestSync(path: string, token: Token, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, token, {...otherParams, ...pagination.page});
      data = data.concat(response.data.items);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(path: string, token: Token, other_params: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Pinterest Analytics', url, token, other_params);

    const res = await fetch(url, {headers: {authorization: 'Bearer ' + token.access_token}});
    const json = await res.json();

    if (!res.ok) {
      console.error('json', json);
      console.error('res headers', res.headers);
      throw new Error(json.code + ': ' + json.message);
    }

    // if need pagination
    const extras = [];
    if (json.bookmark) {
      extras.push(new PaginationComplexResponse({bookmark: json.bookmark}));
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
