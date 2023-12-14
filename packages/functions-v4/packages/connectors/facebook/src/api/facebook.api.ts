import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {FacebookAdsAccount} from '../facebook.account';

export class FacebookAdsAPIClient {
  constructor(private account: FacebookAdsAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, fields = [], otherParams = {}, exclusive = false, after, afterDate) {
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
        const fieldChunks = (0, chunk_array_1.chunkArray)(fields, Math.ceil(fields.length / 2));
        const responses = await Promise.all(
          fieldChunks.map(f => this.request(path, token, f, otherParams, exclusive, after, afterDate))
        );
        const data = [Object.assign(Object.assign({}, responses[0].data[0]), responses[1].data[0])];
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
        if (
          rSince &&
          rUntil &&
          !after &&
          (0, split_date_range_1.canSplitDateRange)({start: rSince, end: rUntil, exclusive})
        ) {
          const dateRanges = (0, split_date_range_1.equallySplitDateRange)({start: rSince, end: rUntil, exclusive});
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

  async requestSync(path, token, fields = [], otherParams = {}, exclusive = false, after, afterDate) {
    let pagination = new PaginationComplexResponse({limit: otherParams.limit, after});
    let data = [];
    while (pagination) {
      otherParams.limit = pagination.page.limit;
      const makeRequest = () =>
        this.request(
          path,
          token,
          fields,
          otherParams,
          exclusive,
          pagination === null || pagination === void 0 ? void 0 : pagination.page.after,
          afterDate
        ).catch(async e => {
          if (e instanceof TryAgainSoonError) {
            await (0, wait_1.wait)(1000);
            return makeRequest();
          }
          throw e;
        });
      const response = await makeRequest();
      data = data.concat(response.data);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }
}
