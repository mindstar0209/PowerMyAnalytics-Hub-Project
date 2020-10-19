import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {pinterestAuthenticationConfig, PinterestAuthenticationConfig} from './pinterest.config';
import fetch from 'node-fetch';
import {AuthorizationError, TooManyRequestsError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';

export type PinterestAccount = ProviderAccountDocument;

export class PinterestOAuthProvider extends ConnectorGrantOAuthProvider<PinterestAccount, PinterestAuthenticationConfig> {
  title = 'Pinterest';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterest', pinterestAuthenticationConfig);
  }

  async request(path: string, token: Token, other_params: any = {}): Promise<DataResponse> {
    // in pagination 'path' is the full url
    const url = path.indexOf(this.config.apiUrl) > -1 ? path : this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Pinterest', url, token, other_params);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if (!res.ok) {
      if ('errors' in json) {
        const error = json.errors[0];
        throw new Error(error.code + ': ' + error.message);
      } else {
        if (json.code === 3 || json.code === 2) {
          throw new AuthorizationError();
        }
        if (json.message === 'You have exceeded your rate limit. Try again later.') {
          throw new TooManyRequestsError(json.message);
        }
        console.error('json', json);
        console.error('res headers', res.headers);
        throw new Error(json.code + ': ' + json.message);
      }
    }

    // if need pagination
    const extras = [];
    if (json.page && json.page.cursor) {
      extras.push(new PaginationComplexResponse(json.page.next));
    }

    return new DataResponse(json.data, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('me/', token, 'profile');
    const account = accountReq.data as any;
    return {
      email: null,
      photoURL: null,
      ...account,
      name: account.first_name + ' ' + account.last_name
    };
  }
}
