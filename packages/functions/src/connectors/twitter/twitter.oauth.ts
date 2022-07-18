import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {AuthorizationError, ServerError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {TwitterAuthenticationConfig, twitterAuthenticationConfig} from './twitter.config';
import {OAuth} from 'oauth';
import * as express from 'express';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
// @ts-ignore
import * as TwitterRequest from 'twitter-lite/dist/twitter';

export type TwitterAccount = ProviderAccountDocument;

export class TwitterOAuthProvider extends ConnectorGrantOAuthProvider<TwitterAccount, TwitterAuthenticationConfig> {
  title = 'Twitter';
  color = {base: '#00aced', contrast: 'white'};

  client: OAuth;

  constructor() {
    super('twitter', twitterAuthenticationConfig);
    this.client = new OAuth(
      this.config.tokenHost + this.config.reqPath,
      this.config.tokenHost + this.config.tokenPath,
      this.config.clientId,
      this.config.clientSecret,
      '1.0A',
      this.redirectUri,
      'HMAC-SHA1'
    );
  }

  getOAuthRequestToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.client.getOAuthRequestToken((error, oauthToken, oauthTokenSecret, results) => {
        if (error) {
          reject(error);
        } else {
          resolve(oauthToken);
        }
      });
    });
  }

  async redirect(req: express.Request, res: express.Response): Promise<express.Response> {
    try {
      const oauthToken = await this.getOAuthRequestToken();

      this.getState(req.query.organizationId as string, res); // Sets cookie
      const redirectUri = this.config.tokenHost + this.config.authorizationPath + '?oauth_token=' + oauthToken;

      console.info('redirectUri', redirectUri);
      return res.json({uri: redirectUri});
    } catch (e) {
      console.error(e);
      throw new ServerError('Error getting oauth request token');
    }
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    console.log(extra.cookies.state);
    console.log(extra.query.oauth_token, extra.cookies.state, extra.query.oauth_verifier);

    const token: oauth2.Token = await new Promise(resolve => {
      this.client.getOAuthAccessToken(
        extra.query.oauth_token,
        extra.cookies.state,
        extra.query.oauth_verifier,
        (error, oauthAccessToken, oauthAccessTokenSecret, results) => {
          if (error) {
            throw new Error('Error getting access token');
          } else {
            console.log('getOAuthAccessToken', {oauthAccessToken, oauthAccessTokenSecret, results});
            resolve({
              access_token: oauthAccessToken,
              access_token_secret: oauthAccessTokenSecret,
            });
          }
        }
      );
    });

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  // async request(path: string, token: oauth2.Token, type: string, other_params: any = {}, api_params: any = {}): Promise<DataResponse> {
  //   console.info('requesting Twitter', path, token, type, other_params);
  //
  //   const twitterRequest = new TwitterRequest({
  //     subdomain: 'api',
  //     ...api_params, // version, extension
  //     consumer_key: this.config.clientId,
  //     consumer_secret: this.config.clientSecret,
  //     access_token_key: token.access_token,
  //     access_token_secret: token.access_token_secret
  //   });
  //   try {
  //     const json = await twitterRequest.get(path, Object.keys(other_params).length > 0 ? other_params : undefined);
  //     delete json._headers;
  //
  //     // pagination
  //     const extras: PaginationComplexResponse[] = [];
  //     let next;
  //     // meta is only in v2
  //     if (json.meta) {
  //       next = json.meta.next_token;
  //     }
  //
  //     if (type === 'tweets' && next) {
  //       extras.push(new PaginationComplexResponse(next));
  //     }
  //
  //     return new DataResponse(json, extras);
  //   } catch (e) {
  //     if (e.errors && e.errors.find((err: any) => err.code === 89 || err.code === 326)) {
  //       throw new AuthorizationError(e.errors[0].message);
  //     } else if (e.isArray){
  //       console.error(e);
  //       throw new Error(e.errors[0].message);
  //     } else {
  //       console.error(e);
  //       throw new Error(e.detail);
  //     }
  //   }
  // }

  // start v1 request
  async request(
    path: string,
    token: oauth2.Token,
    type: string,
    other_params: any = {},
    start?: Date
  ): Promise<DataResponse> {
    console.info('requesting Twitter', path, token, type, other_params, start);
    const twitterRequest = new TwitterRequest({
      subdomain: 'api',
      // ...api_params, // version, extension
      consumer_key: this.config.clientId,
      consumer_secret: this.config.clientSecret,
      access_token_key: token.access_token,
      access_token_secret: token.access_token_secret,
    });

    try {
      const extras = [];
      const json = await twitterRequest.get(path, Object.keys(other_params).length > 0 ? other_params : undefined);
      delete json._headers;

      // tweets pagination by next tweet id, in this case 'json' is a tweets array
      if (type === 'tweets' && json.length > 0) {
        const lastTweetDate = new Date(json[json.length - 1].created_at);
        const lastTweetId = json[json.length - 1].id_str;
        if (start && lastTweetDate > start) {
          // if we have more dates of tweets to fetch
          extras.push(new PaginationComplexResponse(this.nextTweet(lastTweetId)));
        }
      }
      return new DataResponse(json, extras);
    } catch (e) {
      if (e.errors && e.errors.find((err: any) => err.code === 89 || err.code === 326)) {
        throw new AuthorizationError(e.errors[0].message);
      } else {
        console.error(e);
        throw new Error(e.errors[0].message);
      }
    }
  }

  // tweetId is a bigInt, so we have problem with doing tweetId -1.
  // in function: tweetId as a String - returns tweetId -1
  nextTweet(tweetId: string): string {
    // tweetId without last digit
    const number1 = tweetId.slice(0, tweetId.length - 1);
    let number2;
    // last digit check
    const x = Number(tweetId.substr(tweetId.length - 1));
    if (x === 0) {
      return this.nextTweet(number1).concat('', '9');
    } else {
      number2 = (x - 1).toString();
      // case zero ms-digit
      if (number1.length === 0 && number2 === '0') {
        return '';
      }
      return number1.concat('', number2);
    }
  }

  // end v1 request

  async account(token: oauth2.Token) {
    const accountReq = await this.request('account/verify_credentials', token, 'profile', {include_email: true});
    const account = accountReq.data;
    return {
      id: account.id_str,
      name: account.name,
      email: account.email,
      photoURL: account.profile_image_url_https,
    };
  }
}
