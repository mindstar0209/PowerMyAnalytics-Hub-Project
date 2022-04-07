import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {snapchatAuthenticationConfig, SnapchatAuthenticationConfig} from './snapchat.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {SnapchatSubAccount} from './snapchat.connector';
import {admin} from '../../firebase';
import {wait} from '../../../../shared/utils/wait/wait';

export interface SnapchatAccount extends ProviderAccountDocument {
  adAccounts?: SnapchatSubAccount[];
}

export class SnapchatOAuthProvider extends ConnectorGrantOAuthProvider<SnapchatAccount, SnapchatAuthenticationConfig> {
  title = 'Snapchat';
  color = {base: '#fffc00', contrast: 'black', text: 'black'};

  ref: admin.database.Reference = admin.database().ref().child('requests').child('snapchat');

  constructor() {
    super('snapchat', snapchatAuthenticationConfig);
  }

  async requestSync(path: string, token: Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(pagination.page || path, token, type, otherParams, Boolean(pagination.page));
      data = data.concat(response.data[type]);

      pagination = response.extras.length > 0 ? response.extras[0] as PaginationComplexResponse : null;
    }

    return data;
  }

  async waitTime(): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.transaction((lock) => {
        if (lock) {
          const diff = Date.now() - new Date(lock.time).getTime();
          if (diff < 1000) {
            if (lock.count < 100) {
              return {time: lock.time, count: ++lock.count};
            } else {
              resolve(diff);
              return; // Abort transaction
            }
          }
        }
        return {time: Date.now(), count: 1};
      });
      resolve(0);
    });
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, isPaging = false): Promise<DataResponse> {
    // lock, app rate limit is 100 requests per second.
    let timeToWait;
    do {
      timeToWait = await this.waitTime();
      await wait(timeToWait);
    } while (timeToWait);

    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Snapchat', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      if (json.error_code) { // weird non-standard error
        throw new Error(`${json.error_code}: ${json.display_message}, ${json.debug_message}`);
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
    const account = accountReq.data.me;

    return {
      id: account.id,
      organization_id: account.organization_id,
      name: account.display_name,
      email: account.email,
      photoURL: null
    };
  }
}
