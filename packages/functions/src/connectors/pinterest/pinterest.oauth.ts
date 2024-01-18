import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {pinterestAuthenticationConfig, PinterestAuthenticationConfig} from './pinterest.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {PinterestAdsSubAccount} from './pinterest_ads.connector';
import * as oauth2 from 'simple-oauth2';
import {base64encode} from '../../../../shared/utils/base64/base64';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';

export interface PinterestAccount extends ProviderAccountDocument {
  advertisers?: PinterestAdsSubAccount[];
}

export class PinterestOAuthProvider extends ConnectorGrantOAuthProvider<
  PinterestAccount,
  PinterestAuthenticationConfig
> {
  title = 'Pinterest';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterest', pinterestAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code'): Promise<oauth2.AccessToken> {
    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(this.config.clientId + ':' + this.config.clientSecret);

    const headers = {
      authorization: 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded',
    };

    // body encoding
    const details: any = {
      grant_type: grantType,
    };

    switch (grantType) {
      case 'authorization_code':
        details.code = code;
        details.redirect_uri = this.redirectUri;
        break;
      case 'refresh_token':
        details.refresh_token = code;
        details.scope = this.config.authScope;
        break;
      default:
        throw new Error('Unknown grant type: ' + grantType);
    }

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST',
    });

    const token = await res.json();

    token.expires_at = new Date(Date.now() + token.expires_in * 1000);

    if (!token.refresh_token && grantType === 'refresh_token') {
      token.refresh_token = code;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async asyncRequest(path: string, token: Token, body: any = {}): Promise<string> {
    const url = this.config.apiUrl + path;

    console.info('Requesting Pinterest Ads Async', url, token.access_token, body);

    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        Authorization: 'Bearer ' + token.access_token,
        'Content-Type': 'application/json',
      },
    });
    const json = await res.json();
    console.info('Async response', json);

    if (!res.ok) {
      console.error(json);
      throw new Error(json.message);
    }

    return json.token;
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

    console.info('requesting Pinterest', url, token, other_params);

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

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('user_account', token);
    const account = accountReq.data;

    return {
      id: account.id,
      name: account.business_name ? `${account.username} (${account.business_name})` : account.username,
      email: null,
      photoURL: account.profile_image,
    };
  }
}
