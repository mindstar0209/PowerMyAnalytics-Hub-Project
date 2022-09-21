import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {PinterestAccount, PinterestAdsSubAccount} from '../pinterest.account';
import {CodedError} from '@pma-functions/shared/src/errors';

export class PinterestAPIClient {
  apiUrl = 'https://api.pinterest.com/';

  constructor(private account: PinterestAccount) {}

  async request(path: string, params = {}) {
    const url = `${this.apiUrl}${path}?${new URLSearchParams(params)}`;
    console.info('requesting Pinterest', url, this.account.token, params);

    const res = await fetch(url, {
      headers: {
        authorization: `Bearer ${this.account.token.access_token}`,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      let json: any;
      try {
        json = JSON.parse(text);
      } catch (e) {
        console.error(e);
        console.error(text);
        throw new Error('Investigate unknown fetch error, not JSON');
      }

      if ('errors' in json) {
        const error = json.errors[0];
        throw new CodedError(error.code, error.message);
      } else {
        if (json.code === 3 || json.code === 2) {
          throw new httpErrors.Unauthorized();
        }
        if (json.message === 'You have exceeded your rate limit. Try again later.') {
          throw new httpErrors.TooManyRequests(json.message);
        }
        console.error('json', json);
        console.error('res headers', res.headers);
        throw new CodedError(json.code, json.message);
      }
    }

    const json = await res.json();

    // if need pagination
    const extras = [];
    if (json.bookmark) {
      extras.push(new PaginationComplexResponse({bookmark: json.bookmark}));
    }
    return new DataResponse(json.data, extras);
  }

  async me() {
    const res = await this.request('v3/users/me/', this.account.token);
    return res.data;
  }

  async advertisers(): Promise<PinterestAdsSubAccount[]> {
    const res = await this.request('ads/v4/advertisers');
    return res.data;
  }
}
