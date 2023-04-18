import fetch, {Response} from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import * as https from 'https';
import {WooCommerceAccount} from '../woocommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class WooCommerceAPIClient {
  apiUrl = '/wp-json/wc/v3/';

  constructor(private account: WooCommerceAccount) {}

  private async handleRequestError(res: Response) {
    let text = await res.text();
    let json: any;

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
      throw new httpErrors.BadRequest(
        'It look like that your site uses an IP blocker, and because of it we cannot fetch your data.\n' +
          'Please check for IP blockers in your site and remove them.'
      );
    }

    if (json.data) {
      const status = json.data.status;
      const message = `${status} - ${json.message}`;

      if (status === 401) {
        throw new httpErrors.Unauthorized(message);
      }

      if (status === 403 && json.code === 'woocommerce_rest_cannot_view') {
        // we don't know for sure it's solve the error #1638
        throw new httpErrors.Forbidden(
          'Insufficient permissions for the user. Please try to recreate the API keys for user with Shop Manager role'
        );
      }
      console.error(json);
      throw new Error(message);
    }
  }

  private async request(path: string, otherParams: any = {}) {
    const token = this.account.token;
    const urlParams = {consumer_key: token.consumerKey, consumer_secret: token.consumerSecret, ...otherParams};

    const url = `https://${token.siteAddress}${this.apiUrl}${path}?${new URLSearchParams(urlParams)}`;

    console.info('requesting WooCommerce', url, otherParams, token);

    const agent = new https.Agent({rejectUnauthorized: false});

    const res = await fetch(url, {agent});

    if (!res.ok) {
      await this.handleRequestError(res);
    }

    const json = await res.json();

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
    const requestedSettings = await this.request('settings/account', this.account.token);

    return requestedSettings.data;
  }

  private async getReport(path: string, config?: any) {
    return await this.request(path, config);
  }

  async customersReport(config: any) {
    const customers = await this.getReport('customers', config);

    return new DataResponse(customers.data, customers.extras);
  }

  async inventoryReport(config: any) {
    const inventory = await this.getReport('products', config);

    return new DataResponse(inventory.data, inventory.extras);
  }

  async ordersAndLineItemsReport(dateRange: DateRange, otherParams: any) {
    // todo:
    //  when iv`e tried to assemble otherParams with dateRangeParams in the report
    //  it caused creation of large object which was not persistent in it`s structure,
    //  and cussed the error in pagination tests
    const dateRangeParams = dateRange
      ? {after: dateRange.start.toISOString(), before: dateRange.end.toISOString()}
      : {};

    otherParams = {...otherParams, ...dateRangeParams};
    // https://woocommerce.github.io/woocommerce-rest-api-docs/#orders
    const orders = await this.getReport('orders', otherParams);

    console.log('orders', orders);

    return new DataResponse(orders.data, orders.extras);
  }
}
