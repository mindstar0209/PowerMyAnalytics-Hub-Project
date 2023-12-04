import {Token} from 'simple-oauth2';
import {AuthorizationError, BadRequestError, CodedError, TooManyRequestsError} from '../../utils/errors/errors';
import * as queryString from 'query-string';
import {checkAsyncLocalStorageForTimeout, fetchWithSignal, waitWithSignal} from '../../http/async/asyncLocalStorage';

export class GoogleAPIClient {
  constructor(private apiUrl: string) {}

  async request(
    path: string,
    token: Token,
    body: any = null,
    method = 'GET',
    backoffPower = -1,
    paginationType?: string,
    startIndex?: number
  ): Promise<any> {
    checkAsyncLocalStorageForTimeout();

    let url = path.startsWith('http') ? path : this.apiUrl + path;
    if (startIndex) {
      const delimiter = url.indexOf('?') > -1 ? '&' : '?';
      url = url + delimiter + 'start-index=' + startIndex;
    }

    if (backoffPower > -1) {
      const waitSeconds = Math.pow(2, backoffPower) + Math.random();
      console.log('Waiting', waitSeconds, 'seconds');
      await waitWithSignal(Math.round(waitSeconds * 1000)); //Exponential backoff as per google spec https://developers.google.com/analytics/devguides/reporting/core/v3/errors#backoff
    }

    if (!url.includes('bigquery')) {
      // hack, bigquery have a huge body payload
      console.info('Requesting Google', url, token.access_token, JSON.stringify(body), method);
    }

    let res;
    try {
      switch (method) {
        case 'GET':
          res = await fetchWithSignal(url, {
            headers: {authorization: 'Bearer ' + token.access_token},
          });
          break;
        case 'POST':
          res = await fetchWithSignal(url, {
            headers: {
              authorization: 'Bearer ' + token.access_token,
              'content-type': 'application/json',
            },
            body: JSON.stringify(body),
            method,
          });
          break;
        case 'DELETE':
          res = await fetchWithSignal(url, {
            headers: {
              authorization: 'Bearer ' + token.access_token,
              'content-type': 'application/json',
            },
            method,
          });
          break;
        default:
          throw new Error('Must supply type');
      }

      if (res.status === 204) {
        // Success, no content
        return null;
      }

      const json = await res.json();

      if ('error' in json) {
        console.log('Errored in', url);

        if (json.error.message.indexOf('This property is denied access to the API.') !== -1) {
          throw new AuthorizationError(json.error.message);
        }

        console.log(json.error);
        let shouldRetry = json.error.code === 429;

        // GA4 API Quota exceeded - property tokens per hour - shouldn't retry in seconds
        if (json.error.message.indexOf('Exhausted property tokens for a project per hour') !== -1) {
          const propertyId = path.split(':runReport')[0];
          throw new TooManyRequestsError(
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
          return this.request(path, token, body, method, backoffPower + 1);
        }

        if (json.error.message === 'Request contains an invalid argument.') {
          throw new BadRequestError(json.error.message);
        }

        // Don't throw an exception when exporting data to BigQuery and table is not found
        if (json.error.code === 404 && path.includes('insertAll')) {
          console.warn('BigQuery table not found:', json.error.message);
        } else {
          throw new CodedError(json.error.code, json.error.message);
        }
      }

      if ('totalResults' in json && json.totalResults === 0) {
        // No need paginating over an empty result set.
        return json;
      }

      // pagination - accounts.locations.list OR accounts.locations.reviews.list
      // TODO make complex pagination
      if ('nextPageToken' in json) {
        console.log('in pagination nextPageToken');
        let contentType;
        if (url.includes('bigquery')) {
          if (path.includes('tables')) {
            contentType = 'tables';
          } else if (path.includes('datasets')) {
            contentType = 'datasets';
          } else if (path.includes('projects')) {
            contentType = 'projects';
          } else {
            contentType = Object.keys(json)[0];
          }
        } else {
          contentType = Object.keys(json)[0];
        }

        const parsedUrl: any = queryString.parseUrl(url);
        parsedUrl.query.pageToken = json.nextPageToken;
        url = `${parsedUrl.url}?${new URLSearchParams(parsedUrl.query)}`;

        const next = await this.request(url, token);
        // const next = await this.request(path.split('?')[0] + '?' + 'pageToken=' + json.nextPageToken, token);
        if (contentType in next) {
          if (contentType in json) {
            json[contentType] = json[contentType].concat(next[contentType]);
          } else {
            json[contentType] = next[contentType];
          }
        }
      }

      if ('nextLink' in json) {
        // GA connector pagination - getting views
        console.log('in pagination nextLink');
        const contentType = 'rows' in json ? 'rows' : Object.keys(json)[0];
        const next = await this.request(json.nextLink, token);
        json[contentType] = json[contentType].concat(next[contentType]);
      }

      if (json.reports && json.reports.length > 0 && json.reports[0].nextPageToken) {
        // GA connector pagination - reporting
        console.log('in pagination');
        const contentType = Object.keys(json)[0];
        body.reportRequests[0]['pageToken'] = json.reports[0].nextPageToken;
        const next = await this.request(path, token, body, 'POST');
        json[contentType] = json[contentType].concat(next[contentType]);
      }

      if (body && json.rows && json.rows.length === body.limit) {
        // GA4 connector pagination - reporting
        console.log('in pagination');
        body['offset'] = body.offset ? body.offset + body.limit : body.limit;
        const next = await this.request(path, token, body, 'POST');
        json['rows'] = json['rows'].concat(next['rows']);
      }

      if (paginationType) {
        let rows = json[paginationType];
        if (!startIndex) {
          while (rows.length < json.totalResults) {
            rows = rows.concat(
              await this.request(path, token, body, method, backoffPower, paginationType, rows.length)
            );
          }
        } else {
          return rows;
        }
        json[paginationType] = rows;
      }

      return json;
    } catch (e) {
      if (e.type === 'aborted') {
        throw new CodedError(503, 'Timeout: The request has timed out');
      }
      throw e;
    }
  }

  // YYYYMMDD --> YYYY-MM-DD
  // YYYYMMDDHH --> YYYY-MM-DD-HH
  dateFormatting(date: string) {
    let strDate = date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6, 8); // date
    if (date.length > 8) {
      strDate += ` ${date.slice(8, 10)}:00:00`; // datetime
    }
    return strDate;
  }
}
