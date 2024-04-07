import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {TheTradeDeskAccount, TheTradeDeskAdvertiser} from '../thetradedesk.account';
import {convertTSVToJSON, reportSchedulerBody} from '../connectors/thetradedesk/constants';
import {dayTime} from '@pma/shared/utils/date/date';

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

  async partner() {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-partner-query
    const res = await this.request('partner/query', {PageStartIndex: 0, PageSize: 1000});
    return res.data.Result[0];
  }

  async getAdvertisers(account: TheTradeDeskAccount): Promise<TheTradeDeskAdvertiser[]> {
    const advertisers = await this.requestSync('advertiser/query/partner', {
      PageStartIndex: 0,
      PageSize: 10000,
      PartnerId: account.id,
    });

    return advertisers.map((a: any) => ({
      id: a.AdvertiserId,
      name: a.AdvertiserName,
      currency: a.CurrencyCode,
    }));
  }

  async createSchedulerReport(advertiserIds: string[]) {
    // https://partner.thetradedesk.com/v3/portal/reds/doc/AggregatedReports#create-report-schedules
    reportSchedulerBody.AdvertiserFilters = advertiserIds;
    const req = await this.request('/myreports/reportschedule', reportSchedulerBody);

    return req.data.ReportScheduleId;
  }

  async deleteSchedulerReport(schedulerId: string) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/delete-myreports-reportschedule-scheduleid
    await fetch(`https://api.thetradedesk.com/v3/myreports/reportschedule/${schedulerId}`, {
      headers: {
        'TTD-Auth': this.account.token.Token,
      },
      method: 'DELETE',
    });
  }

  async baseReport(path: string, body: any) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-campaign-query-advertiser
    const req = await this.request(path + '/query/advertiser', body);

    return new DataResponse(req.data.Result, req.extras);
  }

  async insightsReport(schedulerId: string) {
    return new AsyncDataResponse(schedulerId);
  }

  async getReportStatus(reportId: string, advertiserId: string) {
    const body = {
      PageStartIndex: 0,
      PageSize: 1000,
      AdvertiserIds: [advertiserId],
      ReportScheduleIds: [reportId],
      ExecutionSpansStartDate: new Date(Date.now() - dayTime),
    };

    // https://partner.thetradedesk.com/v3/portal/api/ref/post-myreports-reportexecution-query-advertisers
    const req = await this.request('myreports/reportexecution/query/advertisers', body);

    // get the newest report data
    return req.data.Result[0];
  }

  async downloadReport(reportStatus: any) {
    const downloadUrl = reportStatus.ReportDeliveries[0].DownloadURL;
    const res = await fetch(downloadUrl, {headers: {'TTD-Auth': this.account.token.Token}});
    console.info('done downloading');

    const text = await res.text();
    const data = await convertTSVToJSON(text);

    return new DataResponse(data);
  }
}
