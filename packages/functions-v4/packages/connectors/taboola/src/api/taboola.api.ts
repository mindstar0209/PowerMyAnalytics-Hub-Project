import nodeFetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TaboolaAccount} from '../taboola.account';
import * as httpErrors from 'http-errors';

export class TaboolaAPIClient {
  apiUrl = 'https://backstage.taboola.com/backstage/api/1.0';

  constructor(private account: TaboolaAccount, private fetch: any = nodeFetch) {}

  private async request(path: string, otherParams?: any): Promise<DataResponse> {
    const token = this.account.token;
    const url = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;

    console.info('requesting Taboola', url, token, otherParams);

    const res = await this.fetch(url, {
      headers: {
        Authorization: 'Bearer ' + token.access_token,
        accept: 'application/json',
      },
    });

    let json;
    if (!res || !res.ok) {
      try {
        json = await res.json();
      } catch (e) {
        const text = await res.text();
        throw new Error('Unknown error: ' + text);
      }

      console.error(json);
      if ('http_status' in json) {
        const errorMessage = `${json.http_status} - ${json.message}`;
        if (json.http_status === 404 && json.message === 'Resource not found') {
          throw new httpErrors.NotFound(errorMessage);
        }
        throw new Error(errorMessage);
      } else if (res.status === 401) {
        throw new httpErrors.Unauthorized(`${json.error} - ${json.error_description}`);
      }

      throw new Error('Unknown error, check log for response');
    } else {
      json = await res.json();
    }

    return new DataResponse(json);
  }

  async me() {
    return this.request('/token-details');
  }

  async getAccounts() {
    // because of firebase size limit - return Dictionary of currency -> subAccounts[] (superuser of `20,000` accounts)
    // https://developers.taboola.com/backstage-api/reference/get-allowed-accounts
    const req = await this.request('/users/current/allowed-accounts');

    return new DataResponse(req.data.results);
  }

  async requestTopContent(account_id: string, otherParams: any = {}) {
    // items (ads) level data - non daily
    // https://developers.taboola.com/backstage-api/reference/top-campaign-content-report
    const req = await this.request(
      `/${account_id}/reports/top-campaign-content/dimensions/item_breakdown`,
      otherParams
    );

    return new DataResponse(req.data.results);
  }

  async requestCampaignSummary(account_id: string, otherParams: any = {}) {
    // campaign level data - daily
    // https://developers.taboola.com/backstage-api/reference/campaign-summary-report
    const req = await this.request(
      `/${account_id}/reports/campaign-summary/dimensions/campaign_day_breakdown`,
      otherParams
    );

    return new DataResponse(req.data.results);
  }

  async summaryByBreakdowns(account_id: string, reportType: string, otherParams: any = {}) {
    // account level data - non daily
    // https://developers.taboola.com/backstage-api/reference/campaign-summary-filters
    const req = await this.request(`/${account_id}/reports/campaign-summary/dimensions/${reportType}`, otherParams);

    return new DataResponse(req.data.results);
  }

  async requestAllCampaigns(account_id: string) {
    // https://developers.taboola.com/backstage-api/reference/get-all-campaigns
    const req = await this.request(`/${account_id}/campaigns`);

    return new DataResponse(req.data.results);
  }
}
