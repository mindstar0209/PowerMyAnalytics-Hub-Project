import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {snapchatAuthenticationConfig, SnapchatAuthenticationConfig} from './snapchat.config';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {SnapchatSubAccount} from './snapcht.connector';

export interface SnapchatAccount extends ProviderAccountDocument {
  adAccounts?: SnapchatSubAccount[];
}


export class SnapchatOAuthProvider extends ConnectorGrantOAuthProvider<SnapchatAccount, SnapchatAuthenticationConfig> {
  title = 'Snapchat';
  color = {base: '#fffc00', contrast: 'black'};

  constructor() {
    super('snapchat', snapchatAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, isPaging: boolean = false): Promise<DataResponse> {
    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Snapchat', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      throw new Error(json.code + ': ' + json.message);
    }

    // pagination
    const extras = [];
    if (json.paging && json.paging.next_link) {
      console.log('in pagination');
      const next = await this.request(json.paging.next_link, access_token, type, {}, true);
      json[type] = json[type].concat(next[type]);
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('me', token.access_token, 'profile');
    const account = (accountReq.data as any).me;

    return {
      id: account.id,
      organization_id: account.organization_id,
      name: account.display_name,
      email: account.email,
      photoURL: null
    }
  }
}
