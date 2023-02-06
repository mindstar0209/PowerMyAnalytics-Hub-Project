import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';

export class BigCommerceAPIClient {
  constructor(private account: BigCommerceAccount) {}

  apiUrl = 'api.bigcommerce.com/stores/';

  async me() {
    const resp = await this.request('/v2/store', 'store');
    this.account.currency = resp.data.currency;
    return resp;
  }

  private async request(path: string, type?: string, otherParams: any = {}) {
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
    // if (type === 'orders' && res.status === 204) {
    //   // handling with orders pagination - no more data
    //   return new DataResponse([]);
    // }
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
      // switch (type) {
      //   case 'customers':
      //   case 'inventory':
      //     const totalPages = Number(json.meta.pagination.total_pages);
      //     if (otherParams.page < totalPages) {
      //       extras.push(new PaginationComplexResponse(otherParams.page + 1));
      //     }
      //     break;
      //   case 'orders':
      //     if (json.length === otherParams.limit) {
      //       extras.push(new PaginationComplexResponse(otherParams.page + 1));
      //     }
      // }
      return new DataResponse(json, extras);
    } catch (e) {
      console.error(e);
      throw e;
    }
  }

  async customersReport(type: string, params: any) {
    return this.request(`/v3/${type}`, 'store', params);
  }

  async inventoryReport(type: 'inventory', params: any) {
    return this.request(`/v3/catalog/products.`, 'store', params);
  }

  async ordersReport(type: string, params: any) {
    return this.request(`/v2/orders${type}`, 'store', params);
  }
}
