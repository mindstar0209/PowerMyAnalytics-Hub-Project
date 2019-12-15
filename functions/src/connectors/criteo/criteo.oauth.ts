import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {CriteoAuthenticationConfig, criteoAuthenticationConfig} from './criteo.config';
import fetch from 'node-fetch';
import {queryString} from '../../utils/query-string/query-string';
import {AuthorizationError} from '../../utils/errors/errors';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';

export interface CriteoAccount extends ProviderAccountDocument {
  advertisers?: {id: string, name: string}[];
}


export class CriteoOAuthProvider extends ConnectorCredentialsOAuthProvider<CriteoAccount, CriteoAuthenticationConfig> {
  title = 'Criteo';
  color = {base: '#FB9816', contrast: 'white'};


  constructor() {
    super('criteo', criteoAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, method?: string, body?: any, other_params: any = {}) {
    const url = this.config.apiUrl + path + '?' + queryString(other_params);

    console.info('requesting Criteo', url, token.access_token, type, method, body, other_params);


    const res = await fetch(url, {
      headers: {
        'authorization': 'Bearer ' + token.access_token,
        'content-type': 'application/json'
      },
      body: JSON.stringify(body),
      method
    });

    // Must trim before parsing for `type=='report'`
    const json = JSON.parse(((await res.text()).trim()));

    if ('message' in json) {
      if (json.message === 'You do not have access to this resource.') {
        throw new AuthorizationError('You do not have access to this resource. Please select role \'Business Manager\' when creating the credentials.');
      }

      console.error(json);
      throw new Error(json.message);
    }

    return json;
  }


  async account(token: Token) {
    const advertisers = await this.request('v1/portfolio', token, 'profile');
    return {
      id: String(advertisers[0].advertiserId),
      name: advertisers[0].advertiserName,
      email: null,
      photoURL: null
    }
  }
}
