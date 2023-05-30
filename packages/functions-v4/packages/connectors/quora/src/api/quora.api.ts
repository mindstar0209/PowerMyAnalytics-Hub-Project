import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {QuoraAccount} from '../quora.account';

export class QuoraAPIClient {
  constructor(private account: QuoraAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('Requesting Quora', reqUrl, token, type, otherParams);
    const res = await fetch(reqUrl, {headers: {authorization: 'Bearer ' + token.access_token}});
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      const message = json.error.message;
      if (message.indexOf('Invalid fields') > -1) {
        throw new BadRequestError(message);
      }
      throw new Error(message);
    }
    // pagination
    const extras = [];
    if (json.paging && json.paging.next) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(otherParams.offset + json.data.length));
    }
    return new DataResponse(json, extras);
  }

  async requestSync(path, token, type, otherParams = {}) {
    let pagination = new PaginationComplexResponse(undefined);
    let data = [];
    while (pagination) {
      otherParams.offset = pagination.page || 0;
      const response = await this.request(path, token, type, otherParams);
      data = data.concat(response.data.data);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }
}
