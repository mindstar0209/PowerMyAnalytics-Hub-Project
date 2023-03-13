import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {BigcommerceAccount} from '../bigcommerce.account';

export class BigcommerceAPIClient {
  constructor(private account: BigcommerceAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    const url = 'https://' + this.config.apiUrl + token.storeId + path + '?' + new URLSearchParams(otherParams);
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
        throw new AuthorizationError(json.title);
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
