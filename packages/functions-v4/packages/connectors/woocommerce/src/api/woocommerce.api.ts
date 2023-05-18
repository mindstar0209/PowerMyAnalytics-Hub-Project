import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import * as https from 'https';
import {WooCommerceAccount} from '../woocommerce.account';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

export class WooCommerceAPIClient {
  constructor(private account: WooCommerceAccount) {}

  apiUrl = '/wp-json/wc/v3/';

  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const urlParams = {
      consumer_key: token.consumerKey,
      consumer_secret: token.consumerSecret,
      ...otherParams,
    };

    const url = `https://${token.siteAddress}${this.apiUrl}${path}?${new URLSearchParams(urlParams)}`;

    console.info('requesting WooCommerce', url, otherParams, token);

    const agent = new https.Agent({rejectUnauthorized: false});

    let res;
    try {
      res = await fetch(url, {agent});
    } catch (e) {
      console.error(e);
      throw new Error(e.message);
    }

    let text = await res.text();
    let json;

    try {
      const startIndex = text.indexOf('[{');
      text = text.substring(startIndex !== -1 ? startIndex : 0); // remove html/xml/php code that come before the actual results array
      json = JSON.parse(text);
    } catch (e) {
      let error = text;
      const regex = new RegExp('<h1>(.*?)</h1>');
      const match = regex.exec(text.toLowerCase());

      if (match) {
        error = match[1];
      }
      console.error(text);
      console.log('logging json', json);

      if (error.includes('406 security incident detected')) {
        throw new httpErrors.Unauthorized('406: Please contact WooCommerce support for further assistance');
      }

      if (
        error.includes('not found') ||
        error.includes('404') ||
        error.includes('access-denied') ||
        text.includes('A BROKEN PAGE')
      ) {
        // The requested URL was not found on this server.
        throw new httpErrors.Unauthorized('404: Please contact WooCommerce support for further assistance');
      }

      throw new Error(error);
    }

    if (json.length === 0 && Number(res.headers.get('x-wp-total'))) {
      throw new UnrecoverableError(
        'It look like that your site uses an IP blocker, and because of it we cannot fetch your data.\n' +
          'Please check for IP blockers in your site and remove them.'
      );
    }

    if (!res.ok) {
      const status = json.data.status;
      const message = `${status} - ${json.message}`;

      if (json.data) {
        if (status === 401) {
          throw new httpErrors.Unauthorized(message);
        }

        if (status === 403 && json.code === 'woocommerce_rest_cannot_view') {
          // we don't know for sure it's solve the error #1638
          throw new httpErrors.Unauthorized(message);
        }

        if (status === 404) {
          throw new httpErrors.Unauthorized(message);
        }
      }

      console.error(json);
      throw new Error(message);
    }

    // pagination
    const extras = [];
    const totalPages = Number(res.headers.get('x-wp-totalpages'));

    if (otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async settings() {
    // https://woocommerce.github.io/woocommerce-rest-api-docs/#settings
    await this.request('settings');
  }

  async customersReport(params: any) {
    // https://woocommerce.github.io/woocommerce-rest-api-docs/#customers
    return await this.request('customers', params);
  }

  async inventoryReport(params: any) {
    // https://woocommerce.github.io/woocommerce-rest-api-docs/#products
    return await this.request('products', params);
  }

  async ordersAndLineItemsReport(params: any) {
    // https://woocommerce.github.io/woocommerce-rest-api-docs/#orders
    return await this.request('orders', params);
  }
}
