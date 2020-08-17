import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {constantcontactAuthenticationConfig, ConstantContactAuthenticationConfig} from './constantcontact.config';

export interface ConstantContactAccount extends ProviderAccountDocument {
  timezone: string;
  campaigns?: any[];
}


export class ConstantContactOAuthProvider extends ConnectorGrantOAuthProvider<ConstantContactAccount, ConstantContactAuthenticationConfig> {
  title = 'ConstantContact (Beta)';
  color = {base: '#1856ed', contrast: 'white'};

  constructor() {
    super('constantcontact', constantcontactAuthenticationConfig);
  }

  async request(path: string, token: oauth2.Token, otherParams: any = {}) {
    otherParams.api_key = this.config.clientId;
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting ConstantContact', url, token, otherParams);

    const res = await fetch(url, {
      headers: {
        'Authorization': 'Bearer ' + token.access_token
      }
    });

    const json = await res.json();

    if (!res.ok) { // TODO
      console.error(json);
      throw new Error();
    }

    return json;
  }

  async account(token: oauth2.Token) {
    const account = await this.request('account/info', token);

    return {
      id: account.email,
      name: `${account.organization_name} (${account.first_name} ${account.last_name})`,
      email: account.email,
      photoURL: null,
      timezone: account.time_zone
    }
  }
}
