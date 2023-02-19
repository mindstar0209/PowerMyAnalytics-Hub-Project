import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class BigCommerceAPIClient {
  apiUrl = 'api.bigcommerce.com/stores/';

  constructor(private account: BigCommerceAccount) {}

  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const url = `https://${this.apiUrl}${token.storeId}${path}?${new URLSearchParams(otherParams)}`;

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

    let json;
    try {
      // check if json data can be created and ensure if it not needs to be changed
      json = await res.json();
    } catch (e) {
      console.error(e);
      throw e;
    }
    if ('errors' in json) {
      console.error(json);
      if (json.status === 403) {
        throw new httpErrors.Unauthorized(json.title);
      }
      console.log('errors logged', new httpErrors.BadRequest(json.errors));
      throw new httpErrors.BadRequest(json.errors); // as in v3 can accept string or undefined
    }
    if ('errors' in json) {
      console.error(json);
      if (json.status === 404) {
        throw new httpErrors.NotFound(json.title);
      }
      throw new httpErrors.NotFound(json.errors); // as in v3 can accept string or undefined
    }

    // pagination
    const extras: any[] = [];

    // rewrite this part till line 57
    const totalPages = Number(json.meta?.pagination.total_pages);

    if (json.meta && json.meta.pagination) {
      if (otherParams.page < totalPages) {
        extras.push(new PaginationComplexResponse(otherParams.page + 1));
      }
    }

    if (otherParams.page && totalPages && otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    } else if (otherParams.limit && json.length === otherParams.limit) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async store() {
    // https://developer.bigcommerce.com/api-reference/bb1daaaeccae0-get-store-information
    const store = await this.request('/v2/store');
    this.account.currency = store.data.currency ?? 'USD';

    return store.data;
  }

  // TODO: insure all reports are working with this method
  private async baseReport(path: string, page: number, otherParams: any = {}) {
    const Params = {
      limit: 250,
      page: page || 1,
    };
    return await this.request(path, {
      Params,
    });
  }

  // async ordersReport(dateRange: DateRange, page: number, filter: 'created' | 'modified') {
  async ordersReport(dateRange: DateRange, page: number, filter: 'created' | 'modified') {
    // https://developer.bigcommerce.com/api-reference/82f91b58d0c98-get-all-orders

    return await this.baseReport(`/v2/orders`, page, {
      ['min_date_' + filter]: dateRange.start.toISOString(),
      ['max_date_' + filter]: dateRange.end.toISOString(),
    });
  }

  // TODO: change to customersReport(dateRange: DateRange, page: number)
  async customersReport(dateRange: DateRange, config: any) {
    // https://developer.bigcommerce.com/api-reference/761ec193054b6-get-all-customers
    return await this.request(`/v3/customers`, {
      limit: 250,
      page: config.page || 1,
    });
  }

  // TODO: change to: async inventoryReport(dateRange: DateRange, page: number) {
  async inventoryReport(dateRange: DateRange, config: any) {
    // https://developer.bigcommerce.com/api-reference/4101d472a814d-get-all-products
    return await this.request(`/v3/catalog/products`, {
      limit: 250,
      page: config.page || 1,
    });
  }
}
