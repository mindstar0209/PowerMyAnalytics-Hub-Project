import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {PinterestAccount} from '../pinterest.account';
import {PinterestAPIClient} from '../api/pinterest.api';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {base64encode} from '@pma/shared/utils/base64/base64';
import fetch from 'node-fetch';

export class PinterestAuth extends UserGrantAuth<PinterestAccount> {
  /***
   * Authentication App: https://developers.pinterest.com/apps/1451068/
   * Admin Users: contactus@powermyanalytics.com
   * Can emulate redirect: No
   */
  constructor() {
    super('pinterest', {
      clientId: '1451068',
      clientSecret: process.env.PINTEREST_CLIENT_SECRET!,
      tokenHost: 'https://api.pinterest.com/',
      tokenPath: 'v5/oauth/token',
      authorizationHost: 'https://www.pinterest.com/',
      authorizationPath: 'oauth',
      authScope:
        'read_boards,read_pins,read_user_followers,read_users,read_advertisers,read_campaigns,read_pin_promotions',
    });
  }

  static getClient(account: Partial<PinterestAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new PinterestAPIClient(account as PinterestAccount);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code'): Promise<oauth2.AccessToken> {
    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(this.config.clientId + ':' + this.config.clientSecret);

    const headers = {
      authorization: 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded',
    };

    // body encoding
    const details: any = {
      grant_type: grantType,
    };

    switch (grantType) {
      case 'authorization_code':
        details.code = code;
        details.redirect_uri = this.redirectUri;
        break;
      case 'refresh_token':
        details.refresh_token = code;
        details.scope = this.config.authScope;
        break;
      default:
        throw new Error('Unknown grant type: ' + grantType);
    }

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST',
    });

    const token = await res.json();

    token.expires_at = new Date(Date.now() + token.expires_in * 1000);

    if (!token.refresh_token && grantType === 'refresh_token') {
      token.refresh_token = code;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    const client = PinterestAuth.getClient({token});
    const me = await client.me();
    return {
      id: me.id,
      email: null,
      photoURL: me.profile_image,
      name: me.business_name, // name might exist in "me", so this is last to override
    };
  }
}
