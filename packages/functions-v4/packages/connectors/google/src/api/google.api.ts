import fetch from 'node-fetch';
import {GoogleAccount} from '../google.account';
import {wait} from '@pma/shared/utils/wait/wait';
// import * as queryString from 'query-string';
// import {DataResponse, PaginationComplexResponse} from "@pma-functions/connectors-base/src/data-response/data-response";
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

const httpErrors = require('http-errors');

export class GoogleAPIClient {
  apiUrl = 'https://www.googleapis.com/';

  constructor(private account: GoogleAccount) {}

  // private async requestSync(path: string, count: number | null = null, contentType?: string): Promise<any[]> {
  //   let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
  //   let data: any[] = [];
  //   while (pagination) {
  //     const response: DataResponse = await this.request(path, count, contentType, pagination.page);
  //     data = data.concat(response.data);
  //
  //     pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
  //   }
  //   return data;
  // }

  async request(
    path: string,
    headers: Dictionary = {},
    body: any = null,
    method = 'GET',
    otherParams: any = {},
    backoffPower = -1,
    objectName?: string
  ): Promise<any> {
    const url = path.startsWith('http') ? path : `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    // if (startIndex) {
    //   const delimiter = url.indexOf('?') > -1 ? '&' : '?';
    //   url = url + delimiter + 'start-index=' + startIndex;
    // }

    if (backoffPower > -1) {
      const waitSeconds = Math.pow(2, backoffPower) + Math.random();
      console.log('Waiting', waitSeconds, 'seconds');
      await wait(Math.round(waitSeconds * 1000)); //Exponential backoff as per google spec https://developers.google.com/analytics/devguides/reporting/core/v3/errors#backoff
    }

    if (!url.includes('bigquery')) {
      // hack, bigquery have a huge body payload
      console.info('Requesting Google', url, this.account.token.access_token, headers, JSON.stringify(body), method);
    }

    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url, {headers: {authorization: 'Bearer ' + this.account.token.access_token}});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            authorization: 'Bearer ' + this.account.token.access_token,
            'content-type': 'application/json',
            ...headers,
          },
          body: JSON.stringify(body),
          method,
        });
        break;
      case 'DELETE':
        res = await fetch(url, {
          headers: {
            authorization: 'Bearer ' + this.account.token.access_token,
            'content-type': 'application/json',
          },
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }

    // if (res.status === 204) {
    //   // Success, no content
    //   return null;
    // }

    const json = await res.json();

    if ('error' in json) {
      console.log('Errored in', url);

      if (json.error.message.indexOf('This property is denied access to the API.') !== -1) {
        throw new httpErrors.Unauthorized(json.error.message);
      }

      console.log(json.error);
      let shouldRetry = json.error.code === 429;

      // GA4 API Quota exceeded - property tokens per hour - shouldn't retry in seconds
      if (json.error.message.indexOf('Exhausted property tokens for a project per hour') !== -1) {
        const propertyId = path.split(':runReport')[0];
        throw new httpErrors.TooManyRequests(
          `GA4 API Quota exceeded for property id: ${propertyId}. | See this article for more information: https://support.powermyanalytics.com/portal/en/kb/articles/community-connector-error-there-was-an-error-caused-by-this-connector`
        );
      }
      if (Array.isArray(json.error.errors) && json.error.errors.length > 0) {
        const reason = json.error.errors[0].reason;
        if (reason === 'userRateLimitExceeded') {
          shouldRetry = true;
        }
        json.error.message += `(${reason})`;
      }

      if (shouldRetry && backoffPower <= 4) {
        // Try again
        console.warn('Retrying -', json.error.message);
        return this.request(path, headers, body, method, otherParams, backoffPower + 1, objectName);
      }

      if (json.error.message === 'Request contains an invalid argument.') {
        throw new httpErrors.BadRequest(json.error.message);
      }

      // Don't throw an exception when exporting data to BigQuery and table is not found
      if (json.error.code === 404 && path.includes('insertAll')) {
        console.warn('BigQuery table not found:', json.error.message);
      } else {
        throw new httpErrors(json.error.code, json.error.message);
      }
    }

    // if ('totalResults' in json && json.totalResults === 0) {
    //   // No need paginating over an empty result set.
    //   return json;
    // }

    // TODO make complex pagination
    // if ('nextPageToken' in json) {
    //   console.log('in pagination nextPageToken');
    //   let contentType;
    //   if (url.includes('bigquery')) {
    //     if (path.includes('tables')) {
    //       contentType = 'tables';
    //     } else if (path.includes('datasets')) {
    //       contentType = 'datasets';
    //     } else if (path.includes('projects')) {
    //       contentType = 'projects';
    //     } else {
    //       contentType = Object.keys(json)[0];
    //     }
    //   } else {
    //     contentType = Object.keys(json)[0];
    //   }
    //
    //   const parsedUrl: any = queryString.parseUrl(url);
    //   parsedUrl.query.pageToken = json.nextPageToken;
    //   url = `${parsedUrl.url}?${new URLSearchParams(parsedUrl.query)}`;
    //
    //   const next = await this.request(url);
    //   // const next = await this.request(path.split('?')[0] + '?' + 'pageToken=' + json.nextPageToken, token);
    //   if (contentType in next) {
    //     if (contentType in json) {
    //       json[contentType] = json[contentType].concat(next[contentType]);
    //     } else {
    //       json[contentType] = next[contentType];
    //     }
    //   }
    // }

    // if ('nextLink' in json) {
    //   // GA connector pagination - getting views
    //   console.log('in pagination nextLink');
    //   const contentType = 'rows' in json ? 'rows' : Object.keys(json)[0];
    //   const next = await this.request(json.nextLink);
    //   json[contentType] = json[contentType].concat(next[contentType]);
    // }

    // if (json.reports && json.reports.length > 0 && json.reports[0].nextPageToken) {
    //   // GA connector pagination - reporting
    //   console.log('in pagination');
    //   const contentType = Object.keys(json)[0];
    //   body.reportRequests[0]['pageToken'] = json.reports[0].nextPageToken;
    //   const next = await this.request(path, body, 'POST');
    //   json[contentType] = json[contentType].concat(next[contentType]);
    // }
    //
    // if (body && json.rows && json.rows.length === body.limit) {
    //   // GA4 connector pagination - reporting
    //   console.log('in pagination');
    //   body['offset'] = body.offset ? body.offset + body.limit : body.limit;
    //   const next = await this.request(path, body, 'POST');
    //   json['rows'] = json['rows'].concat(next['rows']);
    // }

    // if (paginationType) {
    //   let rows = json[paginationType];
    //   if (!startIndex) {
    //     while (rows.length < json.totalResults) {
    //       rows = rows.concat(await this.request(path, body, method, backoffPower, paginationType, rows.length));
    //     }
    //   } else {
    //     return rows;
    //   }
    //   json[paginationType] = rows;
    // }

    const extras: any[] = [];
    return new DataResponse(objectName ? json[objectName] : json, extras);
  }

  async userInfo() {
    const userinfo = await this.request('oauth2/v3/userinfo?alt=json');
    return userinfo.data;
  }
}
