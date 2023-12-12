import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {AppleSearchAdsAccount} from '../applesearchads.account';

export class AppleSearchAdsAPIClient {
  private apiUrl = 'https://api.searchads.apple.com/api/v4/';

  constructor(private account: AppleSearchAdsAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  // async requestSync(path, orgId) {
  //   let pagination = new PaginationComplexResponse(0);
  //   let data = [];
  //   while (pagination) {
  //     const response = await this.provider.request(path, token, {limit: 1000, offset: pagination.page}, orgId);
  //     data = data.concat(response.data);
  //     pagination = response.extras.length > 0 ? response.extras[0] : null;
  //   }
  //   return data;
  // }

  async request(path: string, otherParams: any = {}, orgId = '', method = 'GET', body = null) {
    console.info('requesting Apple Search Ads', path, this.account.token.access_token, method, otherParams, body);
    const headers = {
      authorization: 'Bearer ' + this.account.token.access_token,
      'X-AP-Context': 'orgId=' + orgId,
    };
    let res;
    let url = this.apiUrl + path;
    switch (method) {
      case 'GET':
        url = url + '?' + new URLSearchParams(otherParams);
        res = await fetch(url, {headers});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: Object.assign(Object.assign({}, headers), {'content-type': 'application/json'}),
          body: JSON.stringify(body),
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }
    const json = await res.json();
    if (json.error && 'errors' in json.error) {
      const error = json.error.errors[0];
      console.log('Errored in', url);
      // TODO: handle specific error codes error.messageCode
      throw new httpErrors.HttpError(error.message);
    }
    // pagination
    const extras = [];
    if (json.pagination) {
      const totalResults = json.pagination.totalResults;
      const newOffset = otherParams.offset + json.pagination.itemsPerPage;
      if (newOffset < totalResults) {
        console.log('In pagination');
        extras.push(new PaginationComplexResponse(newOffset));
      }
    }
    return new DataResponse(json.data, extras);
  }

  async getUser() {
    // https://developer.apple.com/documentation/apple_search_ads/get_user_acl
    const response = await this.request('acls');
    return response.data[0];
  }
}
