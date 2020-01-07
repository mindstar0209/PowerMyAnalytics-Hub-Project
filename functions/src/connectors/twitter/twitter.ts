import {OAuthConnector, ProfileObj} from '../../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
import {OAuth} from 'oauth';
import * as cookieParser from 'cookie-parser';
import * as TwitterRequest from 'twitter-lite';
import {AuthorizationError} from "../../helpers/errors";
import * as oauth2 from 'simple-oauth2';









export abstract class Twitter extends OAuthConnector {

  async getAccessToken(code, grant_type = 'authorization_code', req = null) {

    console.log(req.cookies.state);
    console.log(req.query.oauth_token, req.cookies.state, req.query.oauth_verifier);

    return new Promise((resolve) => {
      this.client.getOAuthAccessToken(req.query.oauth_token, req.cookies.state, req.query.oauth_verifier, (error, oauthAccessToken, oauthAccessTokenSecret, results) => {
        if (error) {
          throw new Error('Error getting access token');
        } else {
          console.log('getOAuthAccessToken', {oauthAccessToken, oauthAccessTokenSecret, results});
          resolve({
            token: {
              access_token: oauthAccessToken,
              access_token_secret: oauthAccessTokenSecret
            }
          })
        }
      });
    });
  }

  async request(path: string, access_token: any, type = null, other_params: any = {}) {
    console.info('requesting Twitter', path, access_token, type, other_params);

    const twitterRequest = new TwitterRequest({
      subdomain: "api",
      consumer_key: this.conf.client_id,
      consumer_secret: this.conf.client_secret,
      access_token_key: access_token.access_token,
      access_token_secret: access_token.access_token_secret
    });

    try {
      const json = await twitterRequest.get(path, Object.keys(other_params).length > 0 ? other_params : undefined);
      delete json._headers;
      return json;
    } catch (e) {
      if (e.errors && e.errors.find(err => err.code === 89)) {
        throw new AuthorizationError();
      } else {
        console.error(e);
        throw new Error(e.errors[0].message);
      }
    }
  }


  async profile(token) {
    return await this.request('account/verify_credentials', token, 'profile', {include_email: true});
  }


  id(profile: ProfileObj) {
    return profile.id_str;
  }

}
