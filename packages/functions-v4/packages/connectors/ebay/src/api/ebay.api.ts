import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {EbayAccount} from '../ebay.account';

export class EbayAPIClient {
  constructor(private account: EbayAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}, isPaging) {
    const url = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting eBay', url, token, type, otherParams);
    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
        accept: 'application/json',
        'content-type': 'application/json',
      },
    });
    const json = await res.json();
    console.info('ebay data lastUpdatedDate', json.lastUpdatedDate);
    // pagination - maximum 1000 orders per request
    const extras = [];
    if ('next' in json && type === 'orders') {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.next));
    }
    // throw array of error messages
    if ('errors' in json) {
      console.error(json.errors);
      switch (type) {
        case 'traffic_day':
        case 'traffic_listing':
          if (json.errors[0].message === 'Too many requests') {
            return new DataResponse([]);
          }
      }
      throw new Error(json.errors.map(e => e.message).join(', '));
    }
    return new DataResponse(json, extras);
  }
}
