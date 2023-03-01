import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class BigCommerceAPIClient {
  apiUrl = 'api.bigcommerce.com/stores/';

  constructor(private account: BigCommerceAccount) {}

  // private handleHttpErrors(status: number, title: string) {
  //   console.error(`BigCommerce API error: ${status} ${title}`);
  //   if (status === 403) {
  //     throw new httpErrors.Unauthorized(title);
  //   } else if (status === 404) {
  //     throw new httpErrors.NotFound(`${status}: ${title}`);
  //   }
  //   throw new httpErrors.BadRequest(title);
  // }

  // private async fetchData(path: string, otherParams: any) {
  //   const token = this.account.token;
  //   const url = `https://${this.apiUrl}${token.storeId}${path}?${new URLSearchParams(otherParams)}`;
  //
  //   console.info('requesting BigCommerce', url, token, otherParams);
  //
  //   const res = await fetch(url, {
  //     headers: {
  //       'X-Auth-Token': token.access_token,
  //       'Content-Type': 'application/json',
  //       Accept: 'application/json',
  //     },
  //   });
  //
  //   if (res.status >= 300) {
  //     this.handleHttpErrors(res.status, res.statusText);
  //   }
  //
  //   return res;
  // }

  // private handlePagination(json: any, otherParams: any) {
  //   const extras: any[] = [];
  //
  //   if (json.meta && json.meta.pagination) {
  //     const totalPages = Number(json.meta?.pagination.total_pages);
  //
  //     if (otherParams.page && totalPages && otherParams.page < totalPages) {
  //       extras.push(new PaginationComplexResponse(otherParams.page + 1));
  //     }
  //   } else if (otherParams.limit && json.length === otherParams.limit) {
  //     extras.push(new PaginationComplexResponse(otherParams.page + 1));
  //   }
  //
  //   return extras;
  // }
  //
  // private async handleResponse(res: Response, otherParams: any) {
  //   const json = await res.json();
  //
  //   if ('errors' in json) {
  //     this.handleHttpErrors(json.status, json.statusText);
  //     throw new httpErrors.InternalServerError(json.errors); // as in v3 can accept string or undefined
  //   }
  //
  //   const extras = this.handlePagination(json, otherParams);
  //
  //   return new DataResponse(json.data ?? json, extras);
  // }
  //
  // private async request(path: string, otherParams: any = {}) {
  //   // const res = await this.fetchData(path, otherParams);
  //   const token = this.account.token;
  //   const url = `https://${this.apiUrl}${token.storeId}${path}?${new URLSearchParams(otherParams)}`;
  //   console.info('requesting BigCommerce', url, token, otherParams);
  //
  //   const res = await fetch(url, {
  //     headers: {
  //       'X-Auth-Token': token.access_token,
  //       'Content-Type': 'application/json',
  //       Accept: 'application/json',
  //     },
  //   });
  //
  //   if (res.status >= 300) {
  //     this.handleHttpErrors(res.status, res.statusText);
  //   }
  //
  //   // return res;
  //
  //   if (res.status === 204) {
  //     // handling with pagination - no more data
  //     return new DataResponse([]);
  //   }
  //   return await this.handleResponse(res, otherParams);
  // }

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

    if (res.status >= 300) {
      console.error(`BigCommerce API error: ${res.status} ${res.statusText}`);
      if (res.status === 403) {
        throw new httpErrors.Unauthorized(res.statusText);
      } else if (res.status === 404) {
        throw new httpErrors.NotFound(`${res.status}: ${res.statusText}`);
      }
      throw new httpErrors.BadRequest(res.statusText);
    }
    if (res.status === 204) {
      // handling with pagination - no more data
      return new DataResponse([]);
    }
    try {
      // check if json data can be created and ensure if it not needs to be changed
      const json = await res.json();
      if ('errors' in json) {
        console.error(json);
        if (json.status === 403) {
          throw new httpErrors.Unauthorized(json.title);
        }
        console.log('errors logged', new httpErrors.BadRequest(json.errors));
        throw new httpErrors.BadRequest(json.errors); // ensure it is a string
      }
      // pagination
      const extras: any[] = [];

      if (json.meta && json.meta.pagination) {
        const totalPages = Number(json.meta?.pagination.total_pages);

        if (otherParams.page && totalPages && otherParams.page < totalPages) {
          extras.push(new PaginationComplexResponse(otherParams.page + 1));
        }
      } else if (otherParams.limit && json.length === otherParams.limit) {
        extras.push(new PaginationComplexResponse(otherParams.page + 1));
      }
      return new DataResponse(json, extras);
    } catch (e) {
      console.error(e);
      throw e;
    }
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

  async ordersReport(dateRange: DateRange, config: any) {
    // https://developer.bigcommerce.com/api-reference/82f91b58d0c98-get-all-orders
    const filter = config.filter || 'created';
    delete config.filter;
    return await this.baseReport(`/v2/orders`, {
      ['min_date_' + filter]: dateRange.start.toISOString(),
      ['max_date_' + filter]: dateRange.end.toISOString(),
      page: config.page,
    });
  }

  async customersReport(dateRange: DateRange, page: number | undefined = 1) {
    // https://developer.bigcommerce.com/api-reference/761ec193054b6-get-all-customers
    return await this.baseReport(`/v3/customers`, {page});
  }

  async inventoryReport(dateRange: DateRange, page: number | undefined = 1) {
    // https://developer.bigcommerce.com/api-reference/4101d472a814d-get-all-products
    return await this.request(`/v3/catalog/products`, {page});
  }
}
