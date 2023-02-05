import fetch from 'node-fetch';
import * as oauth2 from 'simple-oauth2';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigCommerceAccount} from '../bigcommerce.account';

export class BigCommerceAPIClient {
  constructor(private account: BigCommerceAccount) {}

  apiUrl = 'api.bigcommerce.com/stores/';

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse
  async me() {
    return await this.request('/v2/store', this.account.token, 'store');
  }
  async request(path: string, token: oauth2.Token, type?: string, otherParams: any = {}) {
    const url = 'https://' + this.apiUrl + token.storeId + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting BigCommerce', url, token, otherParams);
    const res = await fetch(url, {
      headers: {
        'X-Auth-Token': token.access_token,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
    if (type === 'orders' && res.status === 204) {
      // handling with orders pagination - no more data
      return new DataResponse([]);
    }
    const json = await res.json();
    if ('errors' in json) {
      console.error(json);
      if (json.status === 403) {
        throw new httpErrors.Unauthorized(json.title);
      }
      throw new Error(json.errors);
    }
    // pagination
    const extras = [];
    switch (type) {
      case 'customers':
      case 'inventory':
        const totalPages = Number(json.meta.pagination.total_pages);
        if (otherParams.page < totalPages) {
          extras.push(new PaginationComplexResponse(otherParams.page + 1));
        }
        break;
      case 'orders':
        if (json.length === otherParams.limit) {
          extras.push(new PaginationComplexResponse(otherParams.page + 1));
        }
    }
    return new DataResponse(json, extras);
  }
}
