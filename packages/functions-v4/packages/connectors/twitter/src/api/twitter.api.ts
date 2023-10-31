import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TwitterAccount} from '../twitter.account';

// @ts-ignore
import TwitterRequest from 'twitter';

// @ts-ignore
import TwitterAdsAPI from 'twitter-ads';

import {clientId} from '../auth/twitter.auth';

export class TwitterAPIClient {
  constructor(private account: TwitterAccount) {}

  private async request(path: string, type: string, otherParams: any = {}): Promise<DataResponse> {
    const token = this.account.token;

    console.info('Requesting Twitter', path, token, type, otherParams);

    const twitterAdsRequest = new TwitterAdsAPI({
      consumer_key: clientId,
      consumer_secret: process.env.TWITTER_CLIENT_SECRET!,
      access_token: token.access_token,
      access_token_secret: token.access_token_secret,
      sandbox: false, // defaults to true
      api_version: '12',
    });

    if (!(type === 'regularAPI')) {
      // Twitter Ads API
      return new Promise((resolve, reject) => {
        twitterAdsRequest[type](
          path,
          Object.keys(otherParams).length > 0 ? otherParams : undefined,
          async (error: any, resp: any, res: any) => {
            if (error) {
              console.error(error);

              if (error.allErrors && error.allErrors.length) {
                const message = error.allErrors[0].message;
                if (message === 'Too many requests') {
                  reject(new httpErrors.TooManyRequests('Too many requests. Please wait 15 minutes and try again'));
                } else {
                  const errorCode = error.allErrors[0].code;
                  if (errorCode === 'ACTION_NOT_ALLOWED' || errorCode === 'UNAUTHORIZED_ACCESS') {
                    reject(new httpErrors.Unauthorized(message));
                  }
                  if (errorCode === 'INVALID_ACCOUNT_SERVICE_LEVEL') {
                    resolve(new DataResponse([error.allErrors[0].message]));
                  } else {
                    reject(new httpErrors.BadRequest(message));
                  }
                }
              } else {
                reject(error);
              }
            } else {
              const extras = [];
              // The Twitter servers are up, but overloaded with requests. Try again later.
              if (resp?.statusCode === 503) {
                if ('cursor' in otherParams) {
                  extras.push(new PaginationComplexResponse({cursor: otherParams.cursor}));
                } else {
                  extras.push(new PaginationComplexResponse(null));
                }
              }
              const json = res.data ? res.data : [];

              // pagination
              if (res.next_cursor) {
                extras.push(new PaginationComplexResponse({cursor: res.next_cursor}));
              }

              resolve(new DataResponse(json, extras));
            }
          }
        );
      });
    }

    // Twitter v1.1 API
    const twitterRequest = new TwitterRequest({
      consumer_key: clientId,
      consumer_secret: process.env.TWITTER_CLIENT_SECRET!,
      access_token_key: token.access_token,
      access_token_secret: token.access_token_secret,
    });

    try {
      const json = await twitterRequest.get(path, Object.keys(otherParams).length > 0 ? otherParams : undefined);
      return new DataResponse(json);
    } catch (e) {
      console.error(e);
      if (e.find((err: any) => err.code === 89 || err.code === 326 || err.code === 401)) {
        throw new httpErrors.Unauthorized(e.errors[0].message);
      } else {
        throw new Error(e[0].message);
      }
    }
  }

  async requestSync(path: string, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, type, {...otherParams, ...pagination.page});
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async accountInfo() {
    // https://developer.twitter.com/en/docs/twitter-api/v1/accounts-and-users/manage-account-settings/api-reference/get-account-verify_credentials
    const account = await this.request('account/verify_credentials', 'regularAPI', {include_email: true});
    return account.data;
  }

  async accounts() {
    // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/accounts
    return this.requestSync('accounts', 'get');
  }

  async tweets(adAccountID: string, page: any = {}) {
    // https://developer.twitter.com/en/docs/twitter-ads-api/creatives/api-reference/tweets
    const tweets = await this.requestSync(`accounts/${adAccountID}/tweets`, 'get', {
      count: 1000,
      tweet_type: 'PUBLISHED',
      timeline_type: 'ORGANIC',
      trim_user: true,
      tweet_mode: 'extended', // #3352
      exclude_replies: true,
      ...page,
    });
    // The API is not stable, and for some reason we do not get a tweets array even we have next page
    if (!Array.isArray(tweets)) {
      throw new Error('API is not stable, sometimes it missing the tweets array, should investigate');
    }

    return new DataResponse(tweets);
  }
}
