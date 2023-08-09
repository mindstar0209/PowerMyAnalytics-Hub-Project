import fetch from 'node-fetch';
import {GoogleAccount} from '../google.account';
import {wait} from '@pma/shared/utils/wait/wait';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {GoogleSearchConsoleInsightsReportQuery} from '../connectors/google_searchconsole/reports/insights.report';

const httpErrors = require('http-errors');

const googleApiUrls = {
  authentication: 'https://www.googleapis.com/',
  myBusiness: {
    main: 'https://mybusiness.googleapis.com/v4/',
    accounts: 'https://mybusinessaccountmanagement.googleapis.com/v1/',
    locations: 'https://mybusinessbusinessinformation.googleapis.com/v1/',
    insights: 'https://businessprofileperformance.googleapis.com/v1/',
  },
  ads: 'https://googleads.googleapis.com/v14/',
  analytics: {
    main: 'https://www.googleapis.com/analytics/v3/',
    uploads: 'https://www.googleapis.com/upload/analytics/v3/',
    report: 'https://analyticsreporting.googleapis.com/v4/',
    multiChannelFunnels: 'https://analytics.googleapis.com/analytics/v3/',
  },
  GA4: {
    main: 'https://analyticsadmin.googleapis.com/v1alpha/',
    report: 'https://analyticsdata.googleapis.com/v1beta/properties/',
  },
  searchConsole: 'https://www.googleapis.com/webmasters/v3/',
  youtube: {
    data: 'https://www.googleapis.com/youtube/v3/',
    analytics: 'https://youtubeanalytics.googleapis.com/v2/',
  },
  bigQuery: {
    main: 'https://bigquery.googleapis.com/bigquery/v2/',
  },
};

export class GoogleAPIClient {
  apiUrl = 'https://www.googleapis.com/';

  constructor(private account: GoogleAccount) {}

  private async request(
    path: string,
    headers: Dictionary = {},
    body: any = null,
    method = 'GET',
    otherParams: any = {},
    objectName?: string,
    backoffPower = -1
  ): Promise<any> {
    const url = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;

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
        return this.request(path, headers, body, method, otherParams, objectName, backoffPower + 1);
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

    const extras: any[] = [];
    if (body && body.rowLimit && json.rows && json.rows.length === body.rowLimit) {
      // Google Search Console pagination
      extras.push(new PaginationComplexResponse(body.startRow + body.rowLimit));
    }

    return new DataResponse(objectName ? json[objectName] : json, extras);
  }

  async userInfo() {
    const userinfo = await this.request('oauth2/v3/userinfo?alt=json');
    return userinfo.data;
  }

  async sites(): Promise<string[]> {
    this.apiUrl = googleApiUrls.searchConsole;

    // https://developers.google.com/webmaster-tools/v1/sites/list
    const sites = (await this.request('sites')).data;

    if (sites.siteEntry) {
      return sites.siteEntry.map((a: any) => a.siteUrl.replace(/\/$/g, '')); // remove '/' from the end of the siteUrl if exist
    } else {
      return [];
    }
  }

  async sitemaps(siteUrl: string): Promise<DataResponse> {
    this.apiUrl = googleApiUrls.searchConsole;

    // https://developers.google.com/webmaster-tools/v1/sitemaps#resource
    const sitemaps = (await this.request(`sites/${encodeURIComponent(siteUrl)}/sitemaps`)).data;
    return new DataResponse(sitemaps.sitemap ?? []);
  }

  async searchAnalyticsQuery(siteUrl: string, body: GoogleSearchConsoleInsightsReportQuery): Promise<DataResponse> {
    this.apiUrl = googleApiUrls.searchConsole;

    // https://developers.google.com/webmaster-tools/v1/searchanalytics/query
    const query = await this.request(
      `sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      {
        accept: 'application/json',
      },
      body,
      'POST',
      {},
      'rows'
    );

    return new DataResponse(query.data ?? [], query.extras);
  }
}
