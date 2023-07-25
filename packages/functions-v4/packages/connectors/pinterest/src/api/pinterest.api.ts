import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {PinterestAccount, PinterestAdsSubAccount} from '../pinterest.account';
import {CodedError} from '@pma-functions/shared/src/errors';
import {Response} from 'node-fetch';

export interface PinterestAsyncReportInfo {
  report_status: string;
  url: string;
}

export class PinterestAPIClient {
  apiUrl = 'https://api.pinterest.com/v5/';

  constructor(private account: PinterestAccount) {}

  async handleRequestError(res: Response) {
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

  private async asyncRequest(path: string, body: any = {}) {
    const url = this.apiUrl + path;

    console.info('Requesting Pinterest Ads Async', url, this.account.token.access_token, body);

    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        Authorization: `Bearer ${this.account.token.access_token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      await this.handleRequestError(res);
    }

    const json = await res.json();
    console.info('Async response', json);

    return new AsyncDataResponse(json.token);
  }

  async request(path: string, params = {}) {
    const url = `${this.apiUrl}${path}?${new URLSearchParams(params)}`;
    console.info('requesting Pinterest', url, this.account.token, params);

    const res = await fetch(url, {
      headers: {
        authorization: `Bearer ${this.account.token.access_token}`,
      },
    });

    if (!res.ok) {
      await this.handleRequestError(res);
    }

    const json = await res.json();

    // if need pagination
    const extras = [];
    if (json.bookmark) {
      extras.push(new PaginationComplexResponse({bookmark: json.bookmark}));
    }
    console.log(json);
    return new DataResponse(json, extras);
  }

  async requestSync(path: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, {...otherParams, ...pagination.page});

      data = data.concat(response.data.items);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async me() {
    const res = await this.request('user_account');
    return res.data;
  }

  async advertisers(): Promise<PinterestAdsSubAccount[]> {
    // https://developers.pinterest.com/docs/api/v5/#operation/ad_accounts/list
    return await this.requestSync('ad_accounts', {page_size: 250});
  }

  async dimensions(advertiserId: string, type: 'ads' | 'campaigns' | 'ad_groups', params: any) {
    // https://developers.pinterest.com/docs/api/v5/#operation/campaigns/list
    const res = await this.request(`ad_accounts/${advertiserId}/${type}`, params);
    return new DataResponse(res.data.items, res.extras);
  }

  private asyncReportUrl(advertiserId: string) {
    // https://developers.pinterest.com/docs/api/v5/#operation/analytics/get_report
    return `ad_accounts/${advertiserId}/reports`;
  }

  async asyncDeliveryMetrics(advertiserId: string, body: any) {
    // https://developers.pinterest.com/docs/api/v5/#operation/analytics/create_report
    return this.asyncRequest(this.asyncReportUrl(advertiserId), body);
  }

  async asyncRequestStatus(advertiserId: string, token: string): Promise<DataResponse<PinterestAsyncReportInfo>> {
    return this.request(this.asyncReportUrl(advertiserId), {token});
  }
}
