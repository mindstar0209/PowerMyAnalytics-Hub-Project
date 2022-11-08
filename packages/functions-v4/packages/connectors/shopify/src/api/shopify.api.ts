import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShopifyAccount} from '../shopify.account';

export class ShopifyAPIClient {
  constructor(private account: ShopifyAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, otherParams = {}) {
    const url = 'https://' + token.shop_id + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting Shopify', url, token, otherParams);
    const res = await fetch(url, {
      headers: {
        // new users use our public app with access_token, old users use their private app with admin_api_password
        'x-shopify-access-token': token.access_token || token.admin_api_password,
      },
    });
    const json = await res.json();
    if ('errors' in json) {
      console.error(json);
      if (json.errors.indexOf('Invalid API key') > -1) {
        throw new AuthorizationError(json.errors);
      }
      throw new Error(json.errors);
    }
    return json;
  }
}
