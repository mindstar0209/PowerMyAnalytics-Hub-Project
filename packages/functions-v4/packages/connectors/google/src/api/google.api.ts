import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {GoogleAccount} from '../google.account';

export class GoogleAPIClient {
  constructor(private account: GoogleAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse
  async request(path, token, body = null, method = 'GET') {
    const url = this.provider.config.api.searchConsole + path;
    const headers = {authorization: 'Bearer ' + token.access_token};
    console.info('Requesting Google Search Console', {url, token: token.access_token, body, method});
    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url, {headers});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: Object.assign(Object.assign({}, headers), {
            'content-type': 'application/json',
            accept: 'application/json',
          }),
          body: JSON.stringify(body),
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }
    const json = await res.json();
    if ('error' in json) {
      console.log('Errored in', url);
      console.error(json.error);
      throw new CodedError(json.error.code, json.error.message);
    }
    // pagination
    const extras = [];
    if (body && json.rows && json.rows.length === body.rowLimit) {
      console.log('In pagination');
      extras.push(new PaginationComplexResponse(body.startRow + body.rowLimit));
    }
    return new DataResponse(json, extras);
  }
}
