import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {YahooAuthenticationConfig, yahooAuthenticationConfig} from './yahoo.config';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {YahooGeminiSubAccount} from './yahoo.gemini.connector';

export interface YahooAccount extends ProviderAccountDocument {
  advertisers?: YahooGeminiSubAccount[];
}


export class YahooOAuthProvider extends ConnectorGrantOAuthProvider<YahooAccount, YahooAuthenticationConfig> {
  title = 'Yahoo';
  color = {base: '#430297', contrast: 'white'};

  constructor() {
    super('yahoo', yahooAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, method?: string, body?: any, other_params: any = {}): Promise<DataResponse> {
    const url = type === 'profile' ? path + '?' + new URLSearchParams(other_params) : this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('Requesting Yahoo', url, token, type, method, JSON.stringify(body), other_params);

    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url + '&format=json', {headers: {'authorization': 'Bearer ' + token.access_token}});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            'authorization': 'Bearer ' + token.access_token,
            'content-type': 'application/json'
          },
          body: JSON.stringify(body),
          method
        });
        break;
      default:
        throw new Error('Must supply type');
    }

    const json = await res.json();

    if ('errors' in json && json.errors) {
      console.error(json);
      throw new Error(json.errors[0].message);
    }
    if ('error' in json) {
      const e = json.error.detail.content[0];
      console.error(e);
      throw new Error(e);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const accountReq = await this.request(`https://social.yahooapis.com/v1/user/${token.xoauth_yahoo_guid}/profile`, token.access_token, 'profile', 'GET', null, {
      format: 'json'
    });
    const account = (accountReq.data as any).profile;
    const image = account.image.imageUrl;
    return {
      id: account.guid,
      name: account.nickname,
      email: null, // no email in profile
      photoURL: image.indexOf('default') > -1 ? null : image // don't store photoURL if it the default one (https://s.yimg.com/ag/images/default_user_profile_pic_192sq.jpg)
    };
  }
}
