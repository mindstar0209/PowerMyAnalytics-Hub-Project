import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TaboolaAccount} from '../taboola.account';

export class TaboolaAPIClient {
  constructor(private account: TaboolaAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, otherParams = {}) {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting Taboola', url, token, otherParams);
    const res = await fetch(url, {
      headers: {
        Authorization: 'Bearer ' + token.access_token,
        accept: 'application/json',
      },
    });
    let json;
    if (!res.ok) {
      const text = await res.text();
      try {
        json = JSON.parse(text);
      } catch (e) {
        throw new Error('Unknown error: ' + text);
      }
      console.error(json);
      if ('http_status' in json) {
        const errorMessage = json.http_status + ' - ' + json.message;
        if (json.http_status === 404 && json.message === 'Resource not found') {
          throw new UnrecoverableError(errorMessage);
        }
        throw new Error(errorMessage);
      }
      throw new Error('Unknown error, check log for response');
    } else {
      json = await res.json();
    }
    return json;
  }
}
