import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {AuthorizationError, BadRequestError, ServerError, TooManyRequestsError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {TwitterAdsAuthenticationConfig, twitteradsAuthenticationConfig} from './twitterads.config';
import {OAuth} from 'oauth';
import * as express from 'express';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {TwitterAdsSubAccount} from './twitterads.connector';

// @ts-ignore
import * as TwitterRequest from 'twitter-lite/dist/twitter';
// @ts-ignore
import * as TwitterAdsAPI from 'twitter-ads';

export interface TwitterAdsAccount extends ProviderAccountDocument {
  accounts?: TwitterAdsSubAccount[];
}

export class TwitterAdsOAuthProvider extends ConnectorGrantOAuthProvider<
  TwitterAdsAccount,
  TwitterAdsAuthenticationConfig
> {
  title = 'Twitter Ads';
  color = {base: '#00aced', contrast: 'white'};
  logoName = 'twittera_ds/twittera_ds'; // Because of adblockers...

  client: OAuth;

  constructor() {
    super('twitterads', twitteradsAuthenticationConfig);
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

  async requestSync(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, token, type, {...otherParams, ...pagination.page});
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    console.info('requesting Twitter Ads', path, token, type, otherParams);

    const twitterAdsRequest = new TwitterAdsAPI({
      consumer_key: this.config.clientId,
      consumer_secret: this.config.clientSecret,
      access_token: token.access_token,
      access_token_secret: token.access_token_secret,
      sandbox: false, // defaults to true
      api_version: '11',
    });

    if (!(type === 'regularAPI')) {
      return new Promise((resolve, reject) => {
        twitterAdsRequest[type](
          path,
          Object.keys(otherParams).length > 0 ? otherParams : undefined,
          async (error: any, resp: any, res: any) => {
            if (error) {
              console.error(error);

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

    // TODO for get profile and promoted tweets. remove when twitterads will merged into twitter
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
      if (e.errors && e.errors.find((err: any) => err.code === 89 || err.code === 326 || err.code === 401)) {
        throw new AuthorizationError(e.errors[0].message);
      } else {
        console.error(e);
        throw new Error(e.errors[0].message);
      }
    }
  }

  async account(token: oauth2.Token) {
    const accountReq = await this.request('account/verify_credentials', token, 'regularAPI', {include_email: true});
    const account = accountReq.data;
    return {
      id: account.id_str,
      name: account.name,
      email: account.email,
      photoURL: account.profile_image_url_https,
    };
  }
}
