import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TheTradeDeskAccount, TheTradeDeskAdvertiser} from '../thetradedesk.account';
import {wait} from '@pma/shared/utils/wait/wait';

export class TheTradeDeskAPIClient {
  apiUrl = 'https://api.thetradedesk.com/v3/';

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

    const extras = [];
    if (json.TotalFilteredCount > body.PageStartIndex) {
      const totalResults = json.TotalFilteredCount;
      const newOffset = body.PageSize + body.PageStartIndex;
      if (newOffset < totalResults) {
        console.log('In pagination');
        extras.push(new PaginationComplexResponse({PageStartIndex: newOffset}));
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

  async insightsRequest(campaignId: string, backoffPower = -1): Promise<any> {
    const url = `${this.apiUrl}campaign/${campaignId}/metrics`;
    console.info('requesting The Trade Desk', this.account.token, url);

    if (backoffPower > -1) {
      const waitSeconds = Math.pow(2, backoffPower) + Math.random();
      console.log('Waiting', waitSeconds, 'seconds');
      await wait(Math.round(waitSeconds * 1000)); // Exponential backoff https://partner.thetradedesk.com/v3/portal/api/doc/RateLimits
    }

    const res = await fetch(url, {headers: {'TTD-Auth': this.account.token.Token}});
    const json = await res.json();

    const shouldRetry = json.Message === 'Too Many Requests';
    if (shouldRetry && backoffPower <= 4) {
      // Try again
      console.warn('Retrying -', json.Message);
      return this.insightsRequest(campaignId, backoffPower + 1);
    }

    return new DataResponse(json);
  }

  async partner() {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-partner-query
    const res = await this.request('partner/query', {PageStartIndex: 0, PageSize: 1000});
    console.log(res);
    return res.data[0];
  }

  async getAdvertisers(account: TheTradeDeskAccount): Promise<TheTradeDeskAdvertiser[]> {
    const advertisers = await this.requestSync('advertiser/query/partner', {
      PageStartIndex: 0,
      PageSize: 10000,
      PartnerId: account.id,
    });

    const advertiserIdsMap: any = {};
    for (const advertiser of advertisers) {
      const advertiserCampaigns = await this.requestSync('campaign/query/advertiser', {
        PageStartIndex: 0,
        PageSize: 10000,
        AdvertiserId: advertiser.AdvertiserId,
      });

      advertiserIdsMap[advertiser.AdvertiserId] = advertiserCampaigns.map((c: any) => c.CampaignId);
    }

    return advertisers.map((a: any) => ({
      id: a.AdvertiserId,
      name: a.AdvertiserName,
      currency: a.CurrencyCode,
      campaignIds: advertiserIdsMap[a.id],
    }));
  }

  async baseReport(path: string, body: any) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-campaign-query-advertiser
    const req = await this.request(path + '/query/advertiser', body);

    return new DataResponse(req.data, req.extras);
  }

  async insightsReport(campaignIds: string[]) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/get-campaign-campaignid-metrics
    let data: any = [];
    for (const campaignId of campaignIds) {
      const response = await this.insightsRequest(campaignId);
      data = data.concat(response.data);
    }
    return data;
  }
}
