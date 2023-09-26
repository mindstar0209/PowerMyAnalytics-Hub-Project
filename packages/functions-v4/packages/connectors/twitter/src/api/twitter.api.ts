import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TwitterAccount} from '../twitter.account';

export class TwitterAPIClient {
  constructor(private account: TwitterAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, token, type, otherParams = {}) {
    console.info('Requesting Twitter', path, token, type, otherParams);
    const twitterAdsRequest = new TwitterAdsAPI({
      consumer_key: this.config.clientId,
      consumer_secret: this.config.clientSecret,
      access_token: token.access_token,
      access_token_secret: token.access_token_secret,
      sandbox: false,
      api_version: '12',
    });
    if (!(type === 'regularAPI')) {
      // Twitter Ads API
      return new Promise((resolve, reject) => {
        twitterAdsRequest[type](
          path,
          Object.keys(otherParams).length > 0 ? otherParams : undefined,
          async (error, resp, res) => {
            if (error) {
              console.error(error);
              if (error.allErrors && error.allErrors.length) {
                const message = error.allErrors[0].message;
                if (message === 'Too many requests') {
                  reject(new TooManyRequestsError('Too many requests. Please wait 15 minutes and try again'));
                }
                const errorCode = error.allErrors[0].code;
                if (errorCode === 'ACTION_NOT_ALLOWED' || errorCode === 'UNAUTHORIZED_ACCESS') {
                  reject(new AuthorizationError(message));
                }
                reject(new BadRequestError(message));
              }
              reject(error);
            }
            const json = res.data;
            // pagination
            const extras = [];
            if (res.next_cursor) {
              extras.push(new PaginationComplexResponse({cursor: res.next_cursor}));
            }
            resolve(new DataResponse(json, extras));
          }
        );
      });
    }
    // Twitter v1.1 API
    const twitterRequest = new TwitterRequest({
      subdomain: 'api',
      consumer_key: this.config.clientId,
      consumer_secret: this.config.clientSecret,
      access_token_key: token.access_token,
      access_token_secret: token.access_token_secret,
    });
    try {
      const json = await twitterRequest.get(path, Object.keys(otherParams).length > 0 ? otherParams : undefined);
      delete json._headers;
      return new DataResponse(json);
    } catch (e) {
      if (e.errors && e.errors.find(err => err.code === 89 || err.code === 326 || err.code === 401)) {
        throw new AuthorizationError(e.errors[0].message);
      } else {
        console.error(e);
        throw new Error(e.errors[0].message);
      }
    }
  }

  async requestSync(path, token, type, otherParams = {}) {
    let pagination = new PaginationComplexResponse(undefined);
    let data = [];
    while (pagination) {
      const response = await this.request(
        path,
        token,
        type,
        Object.assign(Object.assign({}, otherParams), pagination.page)
      );
      data = data.concat(response.data);
      pagination = response.extras.length > 0 ? response.extras[0] : null;
    }
    return data;
  }
}
