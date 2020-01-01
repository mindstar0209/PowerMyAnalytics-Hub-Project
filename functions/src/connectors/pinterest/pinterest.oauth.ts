import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {pinterestAuthenticationConfig, PinterestAuthenticationConfig} from './pinterest.config';
import fetch from 'node-fetch';
import {AuthorizationError} from '../../utils/errors/errors';

export interface PinterestAccount extends ProviderAccountDocument {
}

export class PinterestOAuthProvider extends ConnectorGrantOAuthProvider<PinterestAccount, PinterestAuthenticationConfig> {
  title = 'Pinterest';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterest', pinterestAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, other_params: any = {}) {
    const url = type === 'pagination' ? path : this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Pinterest', url, token, other_params);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if (!res.ok) {
      if ('errors' in json) {
        const error = json.errors[0];
        throw new Error(error.code + ': ' + error.message);
      } else {
        if (json.code === 3) {
          throw new AuthorizationError();
        }
        console.error('json', json);
        console.error('res headers', res.headers);
        throw new Error(json.code + ': ' + json.message);
      }
    }

    // if need pagination
    if (json.page && json.page.cursor) {
      console.log('in pagination');
      const next = await this.request(json.page.next, token, 'pagination');
      json.data = json.data.concat(next);
    }

    return json.data;
  }

  async account(token: Token) {
    const profile = await this.request('me/', token, 'profile');
    profile.name = profile.first_name + ' ' + profile.last_name;
    profile.email = null;
    return profile;
  }
}
