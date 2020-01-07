import {OAuthConnector, ProfileObj} from '../../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
import {OAuth} from 'oauth';
import * as cookieParser from 'cookie-parser';
import * as TwitterRequest from 'twitter-lite';
import {AuthorizationError} from "../../helpers/errors";

export abstract class Twitter extends OAuthConnector {
  baseTitle = 'Twitter';
  color = {
    base: '#00aced',
    contrast: 'white'
  };

  apiURL: string = 'https://twitter.com/';

  constructor(ref, zoho: ZohoSubscriptionManager, name: string) {
    super(ref, zoho, 'twitter_' + name);
    this.client = new OAuth(
      this.conf.token_host + this.conf.req_path, this.conf.token_host + this.conf.token_path,
      this.conf.client_id, this.conf.client_secret, "1.0A", this.redirect_uri, "HMAC-SHA1");
  }

  redirect(req, res) {
    return cookieParser()(req, res, () => {
      this.client.getOAuthRequestToken((error, oauthToken, oauthTokenSecret, results) => {
        if (error) {
          console.error('Error getting oauth request token');
          res.status(500).json({message: 'Error getting oauth request token'})
        } else {
          res.cookie('state', oauthTokenSecret, {
            maxAge: 3600000,
            secure: true,
            httpOnly: true,
          });

          const redirectUri = this.conf.token_host + this.conf.authorize_path + '?oauth_token=' + oauthToken;
          console.log('Redirecting to:', redirectUri);
          res.redirect(redirectUri);
        }
      });
    });
  }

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

  // Never expires, no need to refresh
  protected async getAccountObjToken(userKey: string, account, accountRef) {
    return {
      token: account.token
    };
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
