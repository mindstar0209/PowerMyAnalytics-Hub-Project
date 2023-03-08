import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {OutbrainAccount} from '../outbrain.account';

export class OutbrainAPIClient {
  constructor(private account: OutbrainAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting Outbrain', reqUrl, token.access_token, type, otherParams);
    const res = await fetch(reqUrl, {
      headers: {
        'OB-TOKEN-V1': token.access_token,
      },
    });
    const json = await res.json();
    if (!res.ok) {
      console.error(json);
      if (res.status === 429) {
        // Number of Reports requests for Marketer exceeded rate limit - 10 report requests per minute
        throw new TooManyRequestsError(
          json.message + " Please wait 1 minute and retry. If it didn't help please backfill this date range"
        );
      }
      if ('errorMessage' in json) {
        if (json.errorMessage === 'Unauthorized') {
          throw new AuthorizationError(json.moreInfo);
        }
        throw new Error(json.errorMessage + ' - ' + json.moreInfo);
      }
      throw new Error(JSON.stringify(json));
    }
    // pagination
    const extras = [];
    const nextOffset = otherParams.offset + otherParams.limit;
    switch (type) {
      case 'report':
        if (json.campaignResults.find(e => e.totalResults > nextOffset)) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
        break;
      case 'report_content':
        if (json.totalResults > nextOffset) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
        break;
      case 'campaigns':
        if (json.totalCount > nextOffset) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
    }
    return new DataResponse(json, extras);
  }
}
