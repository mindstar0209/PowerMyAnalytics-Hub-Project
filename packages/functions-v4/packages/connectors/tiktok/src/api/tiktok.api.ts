import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TikTokAccount} from '../tiktok.account';

export class TikTokAPIClient {
  constructor(private account: TikTokAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, otherParams = {}) {
    // Limit request rate
    let timeToWait;
    do {
      timeToWait = await this.APILockRetryTime();
      await (0, wait_1.wait)(timeToWait);
    } while (timeToWait);
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting TikTok', url, token, otherParams);
    const res = await fetch(url, {headers: {'Access-Token': token.access_token}});
    const json = await res.json();
    if (!res.ok) {
      console.error('json', json);
      throw new Error(JSON.stringify(json));
    } else if (json.code !== 0) {
      console.error('json', json);
      if (json.code === '40100') {
        // Request too frequent
        throw new TryAgainSoonError(json.message);
      }
      throw new Error(`${json.code}: ${json.message}`);
    }
    const extras = [];
    const pageInfo = json.data.page_info;
    if (pageInfo && pageInfo.page < pageInfo.total_page) {
      extras.push(new PaginationComplexResponse({page: pageInfo.page + 1}));
    }
    return new DataResponse(json.data, extras);
  }
}
