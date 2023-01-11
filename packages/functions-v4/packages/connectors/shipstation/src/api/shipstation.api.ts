import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShipStationAccount} from '../shipstation.account';

export class ShipStationAPIClient {
  constructor(private account: ShipStationAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting ShipStation', url, token, otherParams);
    const res = await fetch(url, {
      headers: {Authorization: `Basic ${token.authorization}`},
    });
    if (res.status === 401) {
      throw new AuthorizationError(res.statusText);
    }
    const json = await res.json();
    if (json.Message && json.Message.indexOf('error') !== -1) {
      console.error(`${json.Message} - ${json.ExceptionMessage}`);
      throw new Error(json.Message);
    }
    // pagination
    const extras = [];
    const totalPages = Number(json.pages);
    if (otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }
    return new DataResponse(json, extras);
  }
}
