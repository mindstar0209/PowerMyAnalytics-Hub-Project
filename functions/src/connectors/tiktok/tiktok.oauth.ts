import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {tiktokAuthenticationConfig, TikTokAuthenticationConfig} from './tiktok.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import * as oauth2 from "simple-oauth2";
import {GRANT_TYPE} from "../../../../shared/interfaces/oauth";
import {TikTokSubAccount} from "./tiktok.connector";

export interface TikTokAccount extends ProviderAccountDocument {
  advertisers?: TikTokSubAccount[];
}

export class TikTokOAuthProvider extends ConnectorGrantOAuthProvider<TikTokAccount, TikTokAuthenticationConfig> {
  title = 'TikTok (Beta)';
  color = {base: '#111111', contrast: 'white'};

  additionalRedirectAuthFields = {
    app_id: this.config.clientId,
  };

  constructor() {
    super('tiktok', tiktokAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials', extra: any = null): Promise<oauth2.AccessToken> {
    const authCode = extra.query.auth_code;
    console.log(authCode);

    const body = {
      secret: this.config.clientSecret,
      app_id: this.config.clientId,
      auth_code: authCode
    };

    const res = await fetch(this.config.tokenHost + this.config.tokenPath, {
      headers: {
        'content-type': 'application/json'
      },
      body: JSON.stringify(body),
      method: 'POST'
    });
    const json = await res.json();

    delete json.data.advertiser_ids;

    const token: oauth2.Token = json.data;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  fixIds(txt: string) {
    // Ids are numbers (javascript cant handle big integers, convert to string)
    return txt
      .replace(/"id": ?(\d+)/g, '"id":"$1"')
      .replace(/_id": ?(\d+)/g, '_id":"$1"');
  }

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting TikTok', url, token, type, otherParams);

    const res = await fetch(url, {headers: {'Access-Token': token.access_token}});
    const text = this.fixIds((await res.text()));

    const json = JSON.parse(text);

    if (!res.ok) {
      console.error('json', json);
      throw new Error(JSON.stringify(json));
    } else if (json.code !== 0) {
      console.error('json', json);
      throw new Error(`${json.code}: ${json.message}`);
    }

    const extras = [];
    const pageInfo = json.data.page_info;
    if (pageInfo && pageInfo.page < pageInfo.total_page) { // TODO test pagination
      extras.push(new PaginationComplexResponse({page: pageInfo.page +1}));
    }

    return new DataResponse(json.data, extras);
  }

  async account(token: oauth2.Token) {
    const accountReq = await this.request('user/info/', token, 'profile');
    const account = accountReq.data as any;
    return {
      id: account.id,
      name: account.display_name,
      email: account.email,
      photoURL: null
    };
  }
}
