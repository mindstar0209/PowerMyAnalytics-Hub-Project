import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as crypto from 'crypto';
import {FacebookAdsAccount, FacebookAdsSubAccount} from '../facebook.account';
import {wait} from '@pma/shared/utils/wait/wait';
import {
  NoAccountError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
  UnrecoverableError,
} from '@pma-functions/shared/src/errors';
import {accountStatus} from '../connectors/facebook_ads/constants';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
import {canSplitDateRange, equallySplitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import * as httpErrors from 'http-errors';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class FacebookAdsAPIClient {
  apiUrl = 'https://graph.facebook.com/v16.0/';

  constructor(private account: FacebookAdsAccount) {}

  async me() {
    const res = await this.request('me', ['id', 'name', 'email', 'picture']);
    return res.data;
  }

  async accounts(businessFields = true): Promise<FacebookAdsSubAccount[]> {
    const accountsFields = ['name', 'account_id', 'account_status', 'customconversions.fields(id,name).limit(1000)'];
    if (businessFields) {
      accountsFields.push('business');
      accountsFields.push('business_name');
    }
    try {
      let adAccounts: FacebookAdsSubAccount[] = await this.requestSync('me/adaccounts', accountsFields, {
        limit: 1000,
      });

      // filter out deactivated sub-accounts #2490
      adAccounts = adAccounts.filter(d => !(accountStatus[String(d.account_status)] === 'CLOSED'));

      // Build custom conversions for account
      adAccounts.forEach(d => {
        d.custom = {};
        if (d.customconversions) {
          d.customconversions.data.forEach(({id, name}) => (d.custom[id] = name));
        }
        delete d.customconversions;
      });

      return adAccounts;
    } catch (e) {
      if (e.message.indexOf('business_management') && businessFields) {
        return this.accounts(false);
      }
      throw e;
    }
  }

  private async request(
    path: string,
    fields: string[] = [],
    otherParams: any = {},
    exclusive = false,
    after?: string,
    afterDate?: string,
    token?: string
  ): Promise<DataResponse> {
    // after_date is only used because Instagram media doesn't support since & after.
    if (afterDate && !otherParams.since) {
      throw new Error('When specifying after date column, make sure to include a since date');
    }
    const accessToken = token ?? this.account.token.access_token;
    otherParams.appsecret_proof = crypto
      .createHmac('sha256', process.env.FACEBOOK_CLIENT_SECRET!)
      .update(accessToken)
      .digest('hex');
    // Build new other params, remove date constraints when "afterDate" exists
    const newOtherParams = Object.assign({}, otherParams);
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
        return new DataResponse([], [new PaginationComplexResponse(Object.assign({limit: newLimit}, afterObj))]);
      } else {
        if (fields.length === 1) {
          console.error(`Can't split. Limit is 1. 1 Field only (${fields[0]})`);
          return new DataResponse([{}]); // skip field that we cannot get
        }
        // Limit is 1. In that case, we split by fields, and make 2 synchronous request
        console.log('\nLimit 1. Splitting by fields', after);
        const fieldChunks = chunkArray(fields, Math.ceil(fields.length / 2));
        const responses = await Promise.all(
          fieldChunks.map((f: any) => this.request(path, f, otherParams, exclusive, after, afterDate))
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
        throw new httpErrors.Unauthorized(message);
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
          const dateRanges = equallySplitDateRange({
            start: rSince,
            end: rUntil,
            exclusive,
          });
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
        throw new NoAccountError('facebook_ads');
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
        extras.push(
          new PaginationComplexResponse({
            limit: otherParams.limit,
            after: json.paging.cursors.after,
          })
        );
      }
    }
    return new DataResponse('data' in json ? json.data : json, extras);
  }

  private async requestSync(
    path: string,
    fields: string[] = [],
    otherParams: any = {},
    exclusive = false,
    after?: string,
    afterDate?: string
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse({
      limit: otherParams.limit,
      after,
    });
    let data: any[] = [];
    while (pagination) {
      otherParams.limit = pagination.page.limit;
      const makeRequest: any = () =>
        this.request(
          path,
          fields,
          otherParams,
          exclusive,
          pagination === null || pagination === void 0 ? void 0 : pagination.page.after,
          afterDate
        ).catch(async e => {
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

  async asyncRequest(path: string, fields: string[] = [], other_params: any = {}): Promise<string> {
    const url = this.buildURL(path, fields, other_params);
    const accessToken = this.account.token.access_token;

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
          throw new httpErrors.Unauthorized(
            message +
              ' | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/disconnect-and-reconnect-a-source-from-your-hub'
          );
        }
        if (
          json.error.code === 100 &&
          json.error.message.indexOf('Current combination of data breakdown columns') > -1
        ) {
          // (#100) Current combination of data breakdown columns (action_type, age, country, gender) is invalid
          throw new httpErrors.BadRequest(
            message +
              '. You can find the list of supported breakdown combinations in https://developers.facebook.com/docs/marketing-api/insights/breakdowns'
          );
        }
        if (json.error.code === 3018) {
          // (#3018) The start date of the time range cannot be beyond 37 months from the current date
          throw new httpErrors.BadRequest(message);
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

  async asyncReportData(
    account: FacebookAdsAccount,
    dateRange: DateRange,
    config: any,
    reportInfo: any,
    reportStatus: any,
    limit = 1000,
    after?: string
  ) {
    return this.request(reportInfo + '/insights', [], limit, false, after);
  }

  async asyncReportStatus(account: FacebookAdsAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const status = (await this.request(reportInfo)).data as any;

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
  async insights(account: string, fields: any[], reqParams: any) {
    const req = await this.asyncRequest(account + '/insights', fields, reqParams);
    return new AsyncDataResponse(req);
  }

  async ads(account: string, fields: any[], otherParams: any, after?: string) {
    let ads: DataResponse;
    try {
      ads = await this.request(`${account}/ads`, fields, otherParams, false, after);
    } catch (e) {
      // Ads can fail if requesting preview link.
      if (e.message === 'Unsupported request - method type: get' && fields.includes('preview_shareable_link')) {
        // https://github.com/Power-My-Analytics/issues/issues/2401
        // if (limit === 1) { This solution is in comment because it split to a lot of tasks of 1 ad and it never ends
        fields = fields.filter(f => f !== 'preview_shareable_link');
        ads = await this.request(`${account}/ads`, fields, otherParams, false, after);
        // } else {
        //   // split until got into a single ad that errored with preview_shareable_link
        //   return new DataResponse(
        //     [],
        //     [
        //       new PaginationComplexResponse({
        //         ...config.page,
        //         limit: Math.floor(limit / 2),
        //       }),
        //     ]
        //   );
        // }
      } else {
        throw e;
      }
    }
    return ads;
  }

  async adSets(account: string, fields: any[], otherParams: any, after?: string) {
    return this.request(`${account}/adsets`, fields, otherParams, false, after);
  }

  async campaigns(account: string, fields: any[], otherParams: any, after?: string) {
    return this.request(`${account}/campaigns`, fields, otherParams, false, after);
  }

  async adCreatives(account: string, fields: any[], otherParams: any, after?: string) {
    return this.request(`${account}/adcreatives`, fields, otherParams, false, after);
  }

  async adImages(account: string, fields: any[], otherParams: any, after?: string) {
    return this.request(`${account}/adimages`, fields, otherParams, false, after);
  }

  async pixels(account: string, fields: string[] = []) {
    // TODO make this method synchronous
    return await this.request(account + '/adspixels', fields);
  }

  async stats(id: string, otherParams: any) {
    return await this.request(id + '/stats', [], otherParams);
  }

  async debugToken() {
    // (#100) You must provide an app access token, or a user access token that is an owner or developer of the app
    return await this.request(
      'debug_token',
      [],
      {
        input_token: this.account.token,
      },
      false,
      '',
      '',
      process.env.FACEBOOK_APP_ACCESS_TOKEN
    );
  }

  private buildURL(path: string, fields: string[] = [], otherParams: any = {}, after?: string) {
    let url = this.apiUrl + path + '?';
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

  private buildErrorMessage(error: any): string {
    return [error.message, error.error_user_title, error.error_user_msg].filter(Boolean).join(', ');
  }

  buildAttributionWindows() {
    const click = {
      '1d_click': '1 Day Click',
      '7d_click': '7 Days Click',
      '28d_click': '28 Days Click',
    };
    const view = {
      '1d_view': '1 Days View',
      '7d_view': '7 Days View',
      '28d_view': '28 Days View',
    };

    const windows: Dictionary<string> = {
      '': 'Default (Adset Settings)',
      none: 'No Attribution',
      ...click,
      ...view,
    };
    Object.entries(click).forEach(([cId, cName]) =>
      Object.entries(view).forEach(([vId, vName]) => (windows[[cId, vId].join(',')] = [cName, vName].join(' + ')))
    );

    return windows;
  }
}
