import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TheTradeDeskAccount, TheTradeDeskAdvertiser} from '../thetradedesk.account';
import {wait} from '@pma/shared/utils/wait/wait';
import {RemoteUnZipper} from '@pma-functions/utils-zip/src/remote';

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
    return new DataResponse(json, extras);
  }

  async requestSync(path: string, body: any = {}) {
    let pagination: any = new PaginationComplexResponse(undefined);
    let data: any = [];
    while (pagination) {
      if (pagination.page) {
        body.PageStartIndex = pagination.page;
      }
      const response = await this.request(path, body);
      data = data.concat(response.data.Result);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }

  async insightsRequest(campaignId: string, backoffPower = -1): Promise<any> {
    const url = `${this.apiUrl}campaign/${campaignId}/metrics`;
    console.info('requesting The Trade Desk', this.account.token, url);

    if (backoffPower > -1) {
      const waitSeconds = Math.pow(2, backoffPower) * 1000;
      console.log('Waiting', waitSeconds, 'seconds');
      await wait(waitSeconds); // Exponential backoff https://partner.thetradedesk.com/v3/portal/api/doc/RateLimits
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
      campaignIds: advertiserIdsMap[a.AdvertiserId],
    }));
  }

  async baseReport(path: string, body: any) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-campaign-query-advertiser
    const req = await this.request(path + '/query/advertiser', body);

    return new DataResponse(req.data, req.extras);
  }

  async insightsReport(body: any) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/get-campaign-campaignid-metrics
    const response = await this.request('myreports/reportschedule', body);
    // response.data.ReportScheduleId = '46205397';
    return new AsyncDataResponse(response.data.ReportScheduleId);
  }

  async getReportStatus(reportId: string) {
    const body = {
      PageStartIndex: 0,
      PageSize: 1000,
      AdvertiserIds: ['kymqvpi'],
      ReportScheduleIds: [reportId],
    };
    await wait(10000);
    const req = await this.request('myreports/reportexecution/query/advertisers', body);
    console.log('status', req.data);
    return req.data.Result[0];
  }

  async downloadReport(reportStatus: any) {
    console.log('reportStatusreportStatus', reportStatus);

    const downloadUrl = reportStatus.ReportDeliveries[0].DownloadURL; // v3
    // if (reportStatus.location) {
    //   // v2
    //   const res = await fetch(reportStatus.location, {
    //     headers: {
    //       'Amazon-Advertising-API-ClientId': this.account.token.clientId,
    //       'Amazon-Advertising-API-Scope': config.profile_id,
    //       Authorization: 'Bearer ' + this.account.token.access_token,
    //     },
    //     redirect: 'manual',
    //   });
    //
    //   downloadUrl = res.headers.get('location');
    // }
    const content = await new RemoteUnZipper(downloadUrl as string, 'gz').load();
    console.info('done downloading');

    return JSON.parse(content as string);
  }
}
