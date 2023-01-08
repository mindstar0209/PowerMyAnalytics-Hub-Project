import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {CartStackAccount} from '../cartstack.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {CodedError} from '@pma-functions/shared/src/errors';

export class CartStackAPIClient {
  apiUrl = 'https://admin.cartstack.com/secure/';

  constructor(private account: CartStackAccount) {}

  private async request(path: string, otherParams = {}) {
    const token = this.account.token;
    const urlParams = {siteid: token.site_id, apikey: token.api_key, ...otherParams};
    const url = `${this.apiUrl}${path}?${new URLSearchParams(urlParams)}`;

    console.info('Requesting CartStack', url, token, otherParams);

    const res = await fetch(url);
    if (!res.ok) {
      console.log(await res.text());
      throw new CodedError(res.status, res.statusText);
    }

    const json = await res.json();
    if ('resp' in json && json.resp === 'ERROR') {
      console.error(json);
      if (
        json.err_txt === 'Invalid Site ID' ||
        json.err_txt === 'Invalid Site ID or Site is not Active' ||
        json.err_txt === 'Invalid API Key or Site not active' ||
        json.err_txt === 'Invalid Site ID or API Key'
      ) {
        throw new httpErrors.Unauthorized(json.err_txt);
      }
      throw new Error(json.err_txt);
    }

    return new DataResponse(json);
  }

  async dashboardStats(params: object) {
    // https://help.cartstack.com/article/125-data-api
    return this.request('cartstack_api_dashboardstats.php', params);
  }

  me() {
    return this.dashboardStats({
      days: 1,
    });
  }

  async ordersReport(dateRange: DateRange) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    // https://help.cartstack.com/article/125-data-api
    const report = await this.request('cartstack_api_recoveries.php', {
      startdate: start,
      enddate: end,
    });

    return new DataResponse(report.data.recoveries);
  }

  async sitesReport(dateRange: DateRange) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const report = await this.dashboardStats({
      startdate: start,
      enddate: end,
      returntype: 'day',
    });
    const siteURL = report.data.site.URL;
    return new DataResponse(
      report.data.dashboard.daily.map((datum: any) => {
        const fixed = datum;
        fixed.site_url = siteURL;
        return fixed;
      })
    );
  }
}
