import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {pinterestAuthenticationConfig, PinterestAuthenticationConfig} from './pinterest.config';
import fetch from 'node-fetch';
import {AuthorizationError, BadRequestError, TooManyRequestsError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {PinterestAdsSubAccount} from './pinterest_ads.connector';

export interface PinterestAccount extends ProviderAccountDocument {
  advertisers?: PinterestAdsSubAccount[];
}

export class PinterestOAuthProvider extends ConnectorGrantOAuthProvider<PinterestAccount, PinterestAuthenticationConfig> {
  title = 'Pinterest';
  color = {base: '#C92228', contrast: 'white'};

  constructor() {
    super('pinterest', pinterestAuthenticationConfig);
  }

  async asyncRequest(path: string, token: Token, body: any = {}): Promise<string> {
    const url = this.config.apiUrl + path;

    console.info('Requesting Pinterest Ads Async', url, token.access_token, body);

    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Authorization': 'Bearer ' + token.access_token,
        'Content-Type': 'application/json'
      }
    });
    const json = await res.json();
    console.info('Async response', json);

    if (!res.ok) {
      console.error(json);
      if(json.message_detail && json.message_detail === 'The time range specified is too large, it must be less than 186 days') {
        throw new BadRequestError('The time range specified is too large, if using unique metrics, it must be less than 186 days, if not, please backfill the date range.');
      }
      throw new Error(json.message);
    }

    return json.data.token;
  }

  async request(path: string, token: Token, other_params: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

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
    if (json.bookmark) {
      extras.push(new PaginationComplexResponse({bookmark: json.bookmark}));
    }

    return new DataResponse(json.data, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('v3/users/me/', token);
    const account = accountReq.data;
    return {
      id: account.id,
      email: null,
      photoURL: account.image_small_url,
      ...account,
      name: account.full_name
    };
  }
}
