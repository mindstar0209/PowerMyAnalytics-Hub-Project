import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TwitterAccount} from '../twitter.account';
import {TwitterAPIClient} from '../api/twitter.api';
import {OAuth} from 'oauth';
import * as httpErrors from 'http-errors';
import express from 'express';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';

export const clientId = 'mLK2tcIAlRN6KyFloqMdPxuhm';

export class TwitterAuth extends UserGrantAuth<TwitterAccount> {
  /***
   * Authentication App: https://developer.twitter.com/en/apps/15885211
   * Admin Users: @ShowMeROI
   * Can emulate redirect: No
   */
  client: OAuth;

  constructor() {
    super('twitter', {
      clientId,
      clientSecret: process.env.TWITTER_CLIENT_SECRET!,
      tokenHost: 'https://api.twitter.com/oauth/',
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
    });

    this.client = new OAuth(
      this.config.tokenHost + 'request_token',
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
      throw new httpErrors.InternalServerError('Error getting oauth request token');
    }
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

  static getClient(account: Partial<TwitterAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TwitterAPIClient(account as TwitterAccount);
  }

  async account(token: Token) {
    const client = TwitterAuth.getClient({token});

    const account = await client.accountInfo();
    return {
      id: account.id_str,
      name: account.name,
      email: account.email,
      photoURL: account.profile_image_url_https,
    };
  }
}
