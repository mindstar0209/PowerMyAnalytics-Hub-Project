import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import * as https from 'https';
import {WoocommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class WoocommerceAPIClient {
  constructor(private account: WoocommerceAccount) {}

  apiUrl = '/wp-json/wc/v3/';

  // private async handleRequestError(res: any) {
  //   const text = await res.text();
  //
  //   try {
  //     const startIndex = text.indexOf('[{');
  //     text = text.substring(startIndex !== -1 ? startIndex : 0); // remove html/xml/php code that come before the actual results array
  //     json = JSON.parse(text);
  //   } catch (e) {
  //     let error = text;
  //     const regex = new RegExp('<h1>(.*?)</h1>');
  //     const match = regex.exec(text.toLowerCase());
  //     if (match) {
  //       error = match[1];
  //     }
  //     console.error(text);
  //
  //     if (error.includes('406 security incident detected')) {
  //       throw new httpErrors.NotAcceptable('406: Please contact WooCommerce support for further assistance');
  //     }
  //     throw new Error(error);
  //   }
  //
  //   if (json.length === 0 && Number(res.headers.get('x-wp-total'))) {
  //     throw new httpErrors.UnprocessableEntity(
  //       'It look like that your site uses an IP blocker, and because of it we cannot fetch your data.\n' +
  //       'Please check for IP blockers in your site and remove them.'
  //     );
  //   }
  // }

  // give more spase to method
  private async request(path: string, otherParams: any = {}) {
    const urlParams = Object.assign(
      {consumer_key: this.account.token.consumerKey, consumer_secret: this.account.token.consumerSecret},
      otherParams
    );

    const url = `https://${this.account.token.siteAddress}${this.apiUrl}${path}?${new URLSearchParams(urlParams)}`;

    console.info('requesting WooCommerce', url, otherParams);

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

      if (error.includes('406 security incident detected')) {
        throw new httpErrors.NotAcceptable('406: Please contact WooCommerce support for further assistance');
      }
      throw new Error(error);
    }

    if (json.length === 0 && Number(res.headers.get('x-wp-total'))) {
      throw new httpErrors.UnprocessableEntity(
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
          throw new httpErrors.Forbidden(
            'Insufficient permissions for the user. Please try to recreate the API keys for user with Shop Manager role'
          );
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

  async userSettings() {
    // ask for dummy report to validate keys
    const userReq = await this.request('settings/account', this.account.token);
    return userReq.data;
  }

  private async getReport(path: string, page: number, dateRange?: DateRange, otherParams?: any) {
    let params: any = {
      // change to params
      per_page: 100,
      page: page | 1,
      ...otherParams,
    }; // ...params

    const dateRangeParams = dateRange
      ? {after: dateRange.start.toISOString(), before: dateRange.end.toISOString()}
      : {};
    params = {...params, ...dateRangeParams};

    return await this.request(path, params);
  }

  async customersReport(page: number, otherParams?: any) {
    const customers = await this.getReport('customers', page, otherParams);

    return new DataResponse(customers.data);
  }

  async inventoryReport(page: number, otherParams?: any) {
    const inventory = await this.getReport('products', page, otherParams);

    return new DataResponse(inventory.data);
  }

  async ordersAndLineItemsReport(dateRange: DateRange, page: number, otherParams?: any) {
    const orders = await this.getReport('orders', page, dateRange, otherParams);

    return new DataResponse(orders.data);
  }
}
