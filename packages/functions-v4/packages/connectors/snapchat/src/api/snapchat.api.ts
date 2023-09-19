import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {SnapchatAccount} from '../snapchat.account';

export class SnapchatAPIClient {
  constructor(private account: SnapchatAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}, isPaging = false) {
    // lock, app rate limit is 100 requests per second.
    let timeToWait;
    do {
      timeToWait = await this.APILockRetryTime();
      await (0, wait_1.wait)(timeToWait);
    } while (timeToWait);
    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('Requesting Snapchat', reqUrl, token, type, otherParams);
    const res = await fetch(reqUrl, {headers: {authorization: 'Bearer ' + token.access_token}});
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      if (json.error_code) {
        // weird non-standard error
        throw new Error(`${json.error_code}: ${json.display_message}, ${json.debug_message}`);
      }
      throw new Error(json.code + ': ' + json.message);
    }
    // pagination
    const extras = [];
    if (json.paging && json.paging.next_link) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.paging.next_link));
    }
    return new DataResponse(json, extras);
  }

  async requestSync(path, token, type, otherParams = {}) {
    let pagination = new PaginationComplexResponse(undefined);
    let data = [];
    while (pagination) {
      const response = await this.request(pagination.page || path, token, type, otherParams, Boolean(pagination.page));
      data = data.concat(response.data[type]);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }
}
