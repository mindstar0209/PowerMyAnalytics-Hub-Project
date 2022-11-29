import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {AdRollAccount} from '../adroll.account';

export class AdRollAPIClient {
  constructor(private account: AdRollAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token) {
    const reqUrl = this.config.apiUrl + path;
    console.info('Requesting AdRoll', reqUrl, token.access_token);
    const res = await fetch(reqUrl, {headers: {authorization: 'Bearer ' + token.access_token}});
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      const error = json.errors[0];
      const errorText = error.code + ': ' + error.message;
      if (error.message === 'Invalid user eid in external auth header') {
        throw new httpErrors.Unauthorized(errorText);
      }
      throw new Error(errorText);
    }
    return new DataResponse(json.results);
  }
}
