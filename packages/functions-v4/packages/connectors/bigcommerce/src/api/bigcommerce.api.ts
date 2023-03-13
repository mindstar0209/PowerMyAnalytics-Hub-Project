import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class BigCommerceAPIClient {
  apiUrl = 'https://api.bigcommerce.com/stores/';

  constructor(private account: BigCommerceAccount) {}

  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const url = `${this.apiUrl}${token.storeId}${path}?${new URLSearchParams(otherParams)}`;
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

    if (res.status !== 200) {
      throw new httpErrors.BadRequest(`${res.status}: ${res.statusText}`);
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

      const message = json.title;
      if (json.status === 403) {
        throw new httpErrors.Unauthorized(message);
      } else if (json.status === 404) {
        throw new httpErrors.NotFound(message);
      }
      throw new httpErrors.BadRequest(message);
    }

    // pagination
    const extras: any[] = [];

    const totalPages = Number(json.meta?.pagination.total_pages);
    if ((totalPages && otherParams.page < totalPages) || json.length === otherParams.limit) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async store() {
    // https://developer.bigcommerce.com/api-reference/bb1daaaeccae0-get-store-information
    const store = await this.request('/v2/store');

    return store.data;
  }

  private async baseReport(path: string, otherParams: any = {}) {
    otherParams.limit = 250;
    otherParams.page = otherParams.page || 1;

    return await this.request(path, otherParams);
  }

  async ordersReport(dateRange: DateRange, filter: string, page: number | undefined = undefined) {
    // https://developer.bigcommerce.com/api-reference/82f91b58d0c98-get-all-orders
    return await this.baseReport(`/v2/orders`, {
      ['min_date_' + filter]: dateRange.start.toISOString(),
      ['max_date_' + filter]: dateRange.end.toISOString(),
      page,
    });
  }

  async customersReport(page: number | undefined = undefined) {
    // https://developer.bigcommerce.com/api-reference/761ec193054b6-get-all-customers
    const customers = await this.baseReport(`/v3/customers`, {page});

    return new DataResponse(customers.data.data, customers.extras);
  }

  async inventoryReport(page: number | undefined = undefined) {
    // https://developer.bigcommerce.com/api-reference/4101d472a814d-get-all-products
    const inventory = await this.baseReport(`/v3/catalog/products`, {page});

    return new DataResponse(inventory.data.data, inventory.extras);
  }
}
