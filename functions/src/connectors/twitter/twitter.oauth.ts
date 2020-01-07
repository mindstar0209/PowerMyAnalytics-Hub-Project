import {default as oauth2, Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {AuthorizationError, ServerError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {TwitterAuthenticationConfig, twitterAuthenticationConfig} from './twitter.config';
import {OAuth} from 'oauth';
import * as express from 'express';

export type TwitterAccount = ProviderAccountDocument;

export class TwitterOAuthProvider extends ConnectorGrantOAuthProvider<TwitterAccount, TwitterAuthenticationConfig> {
  title = 'Twitter';
  color = {base: '#00aced', contrast: 'white'};

  client: OAuth;

  constructor() {
    super('twitter', twitterAuthenticationConfig);
    this.client = new OAuth(
      this.config.tokenHost + this.config.reqPath, this.config.tokenHost + this.config.tokenPath,
      this.config.clientId, this.config.clientSecret, '1.0A', this.redirectUri, 'HMAC-SHA1');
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
    })
  }

  async redirect(req: express.Request, res: express.Response): Promise<express.Response> {
    try {
      const oauthToken = await this.getOAuthRequestToken();

      this.getState(req.query.organizationId, res);
      const redirectUri = this.config.tokenHost + this.config.authorizationPath + '?oauth_token=' + oauthToken;

      console.info('redirectUri', redirectUri);
      return res.json({uri: redirectUri});
    } catch(e) {
      throw new ServerError("Error getting oauth request token");
    }
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  async request(path: string, token: Token, other_params: any = {}): Promise<DataResponse> {
    // in pagination 'path' is the full url
    const url = path.indexOf(this.config.apiUrl) > -1 ? path : this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting Pinterest', url, token, other_params);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if (!res.ok) {
      if ('errors' in json) {
        const error = json.errors[0];
        throw new Error(error.code + ': ' + error.message);
      } else {
        if (json.code === 3) {
          throw new AuthorizationError();
        }
        console.error('json', json);
        console.error('res headers', res.headers);
        throw new Error(json.code + ': ' + json.message);
      }
    }

    // if need pagination
    const extras = [];
    if (json.page && json.page.cursor) {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.page.next));
    }

    return new DataResponse(json.data, extras);
  }

  async account(token: Token) {
    const accountReq = await this.request('me/', token, 'profile');
    const account = accountReq.data as any;
    account.name = account.first_name + ' ' + account.last_name;
    account.email = null;
    return account;
  }
}
