import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class BigCommerceAPIClient {
  apiUrl = 'api.bigcommerce.com/stores/';

  constructor(private account: BigCommerceAccount) {}

  async me() {
    const resp = await this.request('/v2/store', 'store');
    const response = {data: resp.data[0]};
    this.account.currency = response.data.currency ?? '';
    return response;
  }

  //  remove type from method call and define it in formated string inside the method
  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const url = 'https://' + this.apiUrl + token.storeId + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting BigCommerce', url, token, otherParams);
    const res = await fetch(url, {
      headers: {
        'X-Auth-Token': token.access_token,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
    if (res.status === 204) {
      // handling with pagination - no more data
      return new DataResponse([]);
    }
    try {
      const json = await res.json();
      if ('errors' in json) {
        console.error(json);
        if (json.status === 403) {
          throw new httpErrors.Unauthorized(json.title);
        }
        throw new Error(json.errors);
      }
      // pagination
      const extras: any[] = [];
      const totalPages = Number(json.meta?.pagination.total_pages);
      if (otherParams.page && totalPages && otherParams.page < totalPages) {
        extras.push(new PaginationComplexResponse(otherParams.page + 1));
      }
      if (otherParams.limit && json.length === otherParams.limit) {
        extras.push(new PaginationComplexResponse(otherParams.page + 1));
      }
      const data = Array.isArray(json.data) ? json.data : [json.data ?? json];

      return new DataResponse(data, extras);
    } catch (e) {
      console.error(e);
      throw e;
    }
  }

  async customersReport(dateRange: DateRange, config: any) {
    return await this.request(`/v3/customers`, {
      ...{
        limit: 250,
        page: config.page || 1,
      },
    });
  }

  async inventoryReport(dateRange: DateRange, config: any) {
    return await this.request(`/v3/catalog/products`, {
      ...{
        limit: 250,
        page: config.page || 1,
      },
    });
  }

  async ordersReport(dateRange: DateRange, config: any) {
    return await this.request(`/v2/orders`, {
      ['min_date_' + config.filter]: dateRange.start.toISOString(),
      ['max_date_' + config.filter]: dateRange.end.toISOString(),
      ...{
        limit: 250,
        page: config.page || 1,
      },
    });
  }
}
