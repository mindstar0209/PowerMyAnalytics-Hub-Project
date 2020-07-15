import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {snapchatAuthenticationConfig, SnapchatAuthenticationConfig} from './snapchat.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {SnapchatSubAccount} from './snapchat.connector';

export interface SnapchatAccount extends ProviderAccountDocument {
  adAccounts?: SnapchatSubAccount[];
}

export class SnapchatOAuthProvider extends ConnectorGrantOAuthProvider<SnapchatAccount, SnapchatAuthenticationConfig> {
  title = 'Snapchat';
  color = {base: '#fffc00', contrast: 'black', text: 'black'};

  constructor() {
    super('snapchat', snapchatAuthenticationConfig);
  }

  async requestSync(path: string, token: Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(pagination.page || path, token, type, otherParams, Boolean(pagination.page));
      data = data.concat((response.data as any)[type]);

      pagination = response.extras.length > 0 ? response.extras[0] as PaginationComplexResponse : null;
    }

    return data;
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, isPaging: boolean = false): Promise<DataResponse> {
    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Snapchat', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      if (json.error_code) { // weird non-standard error
        throw new Error(`${json.error_code}: ${json.display_message}, ${json.debug_message}`)
      }
      throw new Error(json.code + ': ' + json.message);
    }

    // pagination
    const extras = [];
    if (json.paging && json.paging.next_link) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.paging.next_link));
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('me', token, 'profile');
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
