import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TheTradeDeskAccount, TheTradeDeskAdvertiser} from '../thetradedesk.account';

export class TheTradeDeskAPIClient {
  apiUrl = 'https://api.thetradedesk.com';

  constructor(private account: TheTradeDeskAccount) {}

  async request(path: string, body: any = {}) {
    console.info('requesting The Trade Desk', path, this.account.token, body);
    const url = this.apiUrl + path;
    const res = await fetch(url, {
      headers: {
        'TTD-Auth': this.account.token.Token,
        'content-type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      method: 'POST',
    });
    const json = await res.json();

    // TODO check pagination
    const extras = [];
    if (json.TotalFilteredCount > body.PageStartIndex) {
      const totalResults = json.TotalFilteredCount;
      const newOffset = body.PageSize + body.PageStartIndex;
      if (newOffset < totalResults) {
        console.log('In pagination');
        extras.push(new PaginationComplexResponse(newOffset));
      }
    }
    return new DataResponse(json.Result, extras);
  }

  async requestSync(path: string, body: any = {}) {
    let pagination: any = new PaginationComplexResponse(undefined);
    let data: any = [];
    while (pagination) {
      if (pagination.page) {
        body.PageStartIndex = pagination.page;
      }
      const response = await this.request(path, body);
      data = data.concat(response.data);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }

  async getAdvertisers(account: TheTradeDeskAccount): Promise<TheTradeDeskAdvertiser[]> {
    const res = await this.requestSync('advertiser/query/partner', {
      PageStartIndex: 0,
      PageSize: 10000,
      PartnerId: account.id,
    });

    return res.map((a: any) => ({
      id: a.AdvertiserId,
      name: a.AdvertiserName,
      currency: a.CurrencyCode,
    }));
  }

  async partner() {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-partner-query
    const res = await this.request('partner/query');
    return res.data;
  }

  async baseReport(path: string, body: any) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-campaign-query-advertiser
    const req = await this.request(path, body);
    return new DataResponse(req.data.Result, req.extras);
  }
}
