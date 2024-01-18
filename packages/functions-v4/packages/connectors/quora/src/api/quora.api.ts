import nodeFetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {QuoraAccount, QuoraAccountsCampaign, QuoraSubAccount} from '../quora.account';

export class QuoraAPIClient {
  apiUrl = 'https://api.quora.com/ads/v0/';

  constructor(private account: QuoraAccount, private fetch: any = nodeFetch) {} // override fetch for the API offline tests

  private async requestSync(path: string, otherParams: any) {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];

    while (pagination) {
      otherParams.offset = pagination.page || 0;
      const response: DataResponse = await this.request(path, otherParams);
      data = data.concat(response.data.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(path: string, otherParams?: any) {
    const reqUrl = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    const token = this.account.token.access_token;

    console.info('Requesting Quora', reqUrl, token, otherParams);

    const res = await this.fetch(reqUrl, {headers: {authorization: 'Bearer ' + token}});
    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const message = json.error.message;

      if (message.includes('Invalid fields')) {
        throw new httpErrors.BadRequest(message);
      }
      throw new Error(message);
    }

    // pagination
    const extras = [];
    if (json.paging && json.paging.next) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(otherParams.offset + json.data.length));
    }

    return new DataResponse(json, extras);
  }

  async me() {
    // https://www.quora.com/ads/api9169a6d6e9b42452d500a61717d87d15d5fa49ec5b53030741178130#/paths/~1me/get
    const me = await this.request('me');

    return me.data.data;
  }

  private async campaigns(account_id: string): Promise<QuoraAccountsCampaign[]> {
    // https://www.quora.com/ads/api9169a6d6e9b42452d500a61717d87d15d5fa49ec5b53030741178130#/paths/~1campaigns~1{campaign-id}/get
    const res = await this.requestSync(`accounts/${account_id}`, {
      level: 'CAMPAIGN',
      fields: 'campaignId,campaignName',
    });

    return res.map((c: any) => ({id: c.campaignId, name: c.campaignName}));
  }

  async accounts() {
    // https://www.quora.com/ads/api9169a6d6e9b42452d500a61717d87d15d5fa49ec5b53030741178130#/paths/~1accounts~1/get
    const accountsReq = await this.request('accounts/');
    const accounts = accountsReq.data.data;

    const accountsDetails = await Promise.all(
      accounts.map(async (account: any) => {
        const currencyReq = await this.request(`accounts/${account.accountId}`, {
          level: 'ACCOUNT',
          fields: 'accountCurrency',
        });
        const currency = currencyReq.data.data[0].accountCurrency;

        const campaigns = await this.campaigns(account.accountId);

        return {
          id: String(account.accountId),
          name: account.accountName,
          campaigns,
          currency: currency,
        };
      })
    );

    return accountsDetails as QuoraSubAccount[];
  }

  async requestReport(accountId: string, params: any) {
    // https://www.quora.com/ads/api9169a6d6e9b42452d500a61717d87d15d5fa49ec5b53030741178130#/paths/~1accounts~1{account-id}/get
    const report = await this.request(`accounts/${accountId}`, params);

    return new DataResponse(report.data.data, report.extras);
  }
}
