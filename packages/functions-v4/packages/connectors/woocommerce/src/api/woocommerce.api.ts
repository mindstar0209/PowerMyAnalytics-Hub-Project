import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {WoocommerceAccount} from '../woocommerce.account';

export class WoocommerceAPIClient {
  constructor(private account: WoocommerceAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, otherParams = {}) {
    const urlParams = Object.assign(
      {consumer_key: token.consumerKey, consumer_secret: token.consumerSecret},
      otherParams
    );
    const url = 'https://' + token.siteAddress + this.config.apiUrl + path + '?' + new URLSearchParams(urlParams);
    console.info('requesting WooCommerce', url, token, otherParams);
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
      text = text.substr(startIndex !== -1 ? startIndex : 0); // remove html/xml/php code that come before the actual results array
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
        throw new AuthorizationError('406: Please contact WooCommerce support for further assistance');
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
          throw new AuthorizationError(message);
        }
        if (status === 403 && json.code === 'woocommerce_rest_cannot_view') {
          // we don't know for sure it's solve the error #1638
          throw new AuthorizationError(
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
}
