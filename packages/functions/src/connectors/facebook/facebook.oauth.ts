import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {facebookAuthenticationConfig, FacebookAuthenticationConfig} from './facebook.config';
import fetch from 'node-fetch';
import {
  AuthorizationError,
  BadRequestError,
  NoAccountError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
  UnrecoverableError,
} from '../../utils/errors/errors';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {FacebookPage} from './facebook_pages.connector';
import {FacebookAdAccount} from './facebook_ads.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, DateSplitComplexResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import * as crypto from 'crypto';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {facebookOauthScopes} from './facebook.oauth_scopes';
import {wait} from '../../../../shared/utils/wait/wait';

export interface FacebookAccount extends ProviderAccountDocument {
  pages?: FacebookPage[];
  accounts?: FacebookAdAccount[];
}

export class FacebookOAuthProvider extends ConnectorGrantOAuthProvider<FacebookAccount, FacebookAuthenticationConfig> {
  title = 'Facebook & Instagram';
  color = {base: '#3b5998', contrast: 'white'};
  logoName = 'facebook_instagram/facebook_instagram';

  constructor() {
    super('facebook', facebookAuthenticationConfig);
  }

  buildErrorMessage(error: any): string {
    return [error.message, error.error_user_title, error.error_user_msg].filter(Boolean).join(', ');
  }

  async asyncRequest(path: string, token: Token, fields: string[] = [], other_params: any = {}): Promise<string> {
    const url = this.buildURL(path, fields, other_params);
    const accessToken = token.access_token;

    console.info('Requesting Facebook Async', url, accessToken);

    const res = await fetch(url, {
      method: 'POST',
      headers: {authorization: 'Bearer ' + accessToken},
    });
    const json = await res.json();
    console.info('Async response', json);

    if (!res.ok) {
      if (!json.error) {
        throw new Error('Unknown error, check log for response');
      } else {
        const message = this.buildErrorMessage(json.error);
        if (
          json.error.code === 415 || // OAuthException: Two factor authentication required
          json.error.code === 190
        ) {
          // Error validating access token: The session has been invalidated because the user changed their password or Facebook has changed the session for security reasons.
          throw new AuthorizationError(
            message +
              ' | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/disconnect-and-reconnect-a-source-from-your-hub'
          );
        }
        if (
          json.error.code === 100 &&
          json.error.message.indexOf('Current combination of data breakdown columns') > -1
        ) {
          // (#100) Current combination of data breakdown columns (action_type, age, country, gender) is invalid
          throw new BadRequestError(
            message +
              '. You can find the list of supported breakdown combinations in https://developers.facebook.com/docs/marketing-api/insights/breakdowns'
          );
        }
        if (json.error.code === 3018) {
          // (#3018) The start date of the time range cannot be beyond 37 months from the current date
          throw new BadRequestError(message);
        }
        if (json.error.code === 100 && json.error.message.indexOf('permission denied') > -1) {
          // (#100) permission denied
          throw new UnrecoverableError(message); // TODO consider authentication error here
        }

        throw new Error(message);
      }
    }

    return json.report_run_id;
  }

  async asyncReportStatus(account: FacebookAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const status = (await this.request(reportInfo, account.token)).data as any;

    const isTimeout = status.time_ref * 1000 < Date.now() - dayTime;
    console.log(status, isTimeout);

    if (status.async_status === 'Job Completed') {
      return true;
    }

    if (status.async_status === 'Job Failed' || isTimeout) {
      if (toShortISO(dateRange.start) !== toShortISO(dateRange.end)) {
        const dateRanges = equallySplitDateRange(dateRange);
        console.info('Data limit reached. Splitting request by date', dateRanges);
        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end, true))
        );
      }

      throw new TryAgainSoonResetAuxiliaryError();
    }

    return false;
  }

  async asyncReportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: any,
    reportInfo: any,
    reportStatus: any,
    limit = 1000,
    after?: string
  ) {
    return this.request(reportInfo + '/insights', account.token, [], {limit: limit}, false, after);
  }

  buildURL(path: string, fields: string[] = [], otherParams: any = {}, after?: string) {
    let url = this.config.apiUrl + path + '?';
    if (fields.length > 0) {
      url += 'fields=' + fields.join(',');
    }
    // Update other get parameters
    Object.keys(otherParams).forEach(
      k =>
        (url = url +=
          '&' + k + '=' + (typeof otherParams[k] === 'object' ? JSON.stringify(otherParams[k]) : otherParams[k]))
    );

    if (after) {
      url += '&after=' + after;
    }

    return url;
  }

  async requestSync(
    path: string,
    token: Token,
    fields: string[] = [],
    otherParams: any = {},
    exclusive = false,
    after?: string,
    afterDate?: string
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse({limit: otherParams.limit, after});
    let data: any[] = [];
    while (pagination) {
      otherParams.limit = pagination.page.limit;
      const makeRequest: any = () =>
        this.request(path, token, fields, otherParams, exclusive, pagination?.page.after, afterDate).catch(async e => {
          if (e instanceof TryAgainSoonError) {
            await wait(1000);
            return makeRequest();
          }
          throw e;
        });
      const response: DataResponse = await makeRequest();
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(
    path: string,
    token: Token,
    fields: string[] = [],
    otherParams: any = {},
    exclusive = false,
    after?: string,
    afterDate?: string
  ): Promise<DataResponse<any[]>> {
    // after_date is only used because Instagram media doesn't support since & after.
    if (afterDate && !otherParams.since) {
      throw new Error('When specifying after date column, make sure to include a since date');
    }

    const accessToken = token.access_token;

    otherParams.appsecret_proof = crypto
      .createHmac('sha256', this.config.clientSecret)
      .update(accessToken)
      .digest('hex');

    // Build new other params, remove date constraints when "afterDate" exists
    const newOtherParams = {...otherParams};
    if (afterDate) {
      delete newOtherParams.since;
      delete newOtherParams.until;
    }
    const url = this.buildURL(path, fields, newOtherParams, after);

    console.info('Requesting Facebook', url, accessToken);
    const res = await fetch(url, {headers: {authorization: 'Bearer ' + accessToken}});
    const json = await res.json();

    // In case limit error
    const splitLimit = async () => {
      const newLimit = Math.floor(otherParams.limit / 2);
      if (newLimit !== 0) {
        console.info('Data limit reached. Reducing request limit to', newLimit);
        const afterObj = after ? {after} : {}; // for &after=null FB API return an empty array - should avoid this one
        return new DataResponse(
          [],
          [
            new PaginationComplexResponse({
              limit: newLimit,
              ...afterObj,
            }),
          ]
        );
      } else {
        if (fields.length === 1) {
          console.error(`Can't split. Limit is 1. 1 Field only (${fields[0]})`);
          return new DataResponse([{}]); // skip field that we cannot get
        }

        // Limit is 1. In that case, we split by fields, and make 2 synchronous request
        console.log('\nLimit 1. Splitting by fields', after);
        const fieldChunks = chunkArray(fields, Math.ceil(fields.length / 2));
        const responses = await Promise.all(
          fieldChunks.map(f => this.request(path, token, f, otherParams, exclusive, after, afterDate))
        );
        const data = [{...responses[0].data[0], ...responses[1].data[0]}];
        return new DataResponse(data, responses[0].extras);
      }
    };

    if (!res.ok) {
      if (!json.error) {
        console.error(json);
        throw new Error('Unknown error, check log for response');
      }

      const message = this.buildErrorMessage(json.error);

      if (
        json.error.code === 190 || // Error validating access token: some more specific error here
        json.error.code === 200 || // OAuthException: Requires ads_management permission to manage the object
        json.error.code === 294 || // Managing advertisements requires an access token with the extended permission for ads_management
        json.error.code === 10
      ) {
        // OAuthException: can happen when you switch your Instagram Business Account to an Instagram Creator Account.
        throw new AuthorizationError(message);
      }

      if (json.error.code === 100 && json.error.message === '(#100) Permission Denied') {
        throw new UnrecoverableError(message);
      }

      if (
        json.error.code === 1 || // Please reduce the amount of data you're asking for, then retry your request
        (json.error.code === 100 && json.error.error_subcode === 1504016) || // Time range too long
        (json.error.code === 100 &&
          json.error.message === '(#100) There cannot be more than 30 days (2592000 s) between since and until.')
      ) {
        const rSince = otherParams.time_range ? otherParams.time_range.since : otherParams.since;
        const rUntil = otherParams.time_range ? otherParams.time_range.until : otherParams.until;

        // get report type
        if (rSince && rUntil && !after && canSplitDateRange({start: rSince, end: rUntil, exclusive})) {
          const dateRanges = equallySplitDateRange({start: rSince, end: rUntil, exclusive});
          console.info('Data limit reached. Splitting request by date', dateRanges);
          return new DataResponse(
            [],
            dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
          );
        } else {
          return splitLimit();
        }
      } else if (json.error.code === 100 && json.error.error_subcode === 2108006) {
        if (otherParams.limit === 1) {
          return new DataResponse([]);
        }
        return splitLimit(); // Media Posted Before Business Account Conversion, reducing limit
      } else if (json.error.code === 2) {
        return splitLimit(); // (#2) Service temporarily unavailable
      } else if (json.error.code === 401) {
        throw new NoAccountError(this.type);
      }

      // else if (json.error.code === 100 && json.error.error_subcode === 2446211) { // OLD ERROR THAT FACEBOOK FIXED
      //   console.warn('Retrying without story-spec');
      //   const nextPage = {limit: otherParams.limit, after: after || null, getStorySpec: false};
      //   return new DataResponse([], [new PaginationComplexResponse(nextPage)])
      // }

      if (
        message.includes('Wait a bit and try again') ||
        message.includes('Wait a while and try again') ||
        message.includes('Application request limit reached')
      ) {
        // Application request limit reached, Too many API requests, There have been too many calls from this app. Wait a bit and try again
        // Application request limit reached, Too many API requests, There have been too many calls from this app. Wait a while and try again // #3295
        // This message can be multilingual.
        throw new TryAgainSoonError(message);
      }

      console.error(url); // Requests are parallel, need to know which one crashed
      console.error(json.error);
      throw new Error(message);
    }

    const extras = [];
    if (
      !afterDate ||
      (json.data &&
        json.data.length > 0 &&
        new Date(json.data[json.data.length - 1][afterDate]) > new Date(otherParams.since))
    ) {
      if (json.paging && json.paging.next && json.paging.cursors) {
        console.info('Asking for next data');

        extras.push(new PaginationComplexResponse({limit: otherParams.limit, after: json.paging.cursors.after}));
      }
    }

    return new DataResponse('data' in json ? json.data : json, extras);
  }

  urlParamsUTM(params: any[]) {
    const utm: Dictionary<string | null> = {};
    params.forEach(urlParams => {
      utm.source = utm.source || urlParams.get('utm_source') || null;
      utm.medium = utm.medium || urlParams.get('utm_medium') || null;
      utm.campaign = utm.campaign || urlParams.get('utm_campaign') || null;
      utm.content = utm.content || urlParams.get('utm_content') || null;
      utm.term = utm.term || urlParams.get('utm_term') || null;
    });
    return utm;
  }

  async getScopes(
    accountSnapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<Dictionary<{label: string; isAuthorized: boolean}>> {
    const account = await this.getAccount(accountSnapshot);

    // (#100) You must provide an app access token, or a user access token that is an owner or developer of the app
    const token = {access_token: this.config.appAccessToken};

    // https://developers.facebook.com/docs/graph-api/reference/v14.0/debug_token
    const tokenDebug: DataResponse = await this.request('debug_token', token, [], {
      input_token: account.token.access_token,
    });

    return this.getAuthorizedScopes(tokenDebug.data.scopes || [], facebookOauthScopes);
  }

  async account(token: Token) {
    const account = (await this.request('me', token, ['id', 'name', 'email', 'picture'])).data as any;

    console.info('Facebook account', account);

    return {
      id: account.id,
      name: account.name,
      email: account.email || null,
      timezone: 'America/Los_Angeles',
      photoURL: `https://graph.facebook.com/${account.id}/picture?type=small`,
    };
  }
}
