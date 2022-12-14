import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {EbayAccount} from '../ebay.account';
import {EbayAPIClient} from '../api/ebay.api';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {base64encode} from '@pma/functions/src/utils/base64/base64';
import fetch from 'node-fetch';

export class EbayAuth extends UserGrantAuth<EbayAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('ebay', {
      clientId: 'PMAIndus-Analytic-PRD-f246ab013-d26ccdf5',
      clientSecret: process.env.EBAY_CLIENT_SECRET!,
      tokenHost: 'https://api.ebay.com/identity/v1/oauth2/',
      tokenPath: 'token',
      authorizationHost: 'https://auth.ebay.com/oauth2/',
      authorizationPath: 'authorize',
      authScope:
        'https://api.ebay.com/oauth/api_scope https://api.ebay.com/oauth/api_scope/sell.marketing.readonly https://api.ebay.com/oauth/api_scope/sell.marketing https://api.ebay.com/oauth/api_scope/sell.inventory.readonly https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.account.readonly https://api.ebay.com/oauth/api_scope/sell.account https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
      redirectUri: 'PMA_Industries_-PMAIndus-Analyt-uuozuy',
      // accountDeletionEndpoint:
      //   'https://us-central1-power-my-analytics.cloudfunctions.net/connectors-ebay-deleteAccount',
      // verificationToken: 'ba693fc0-1945-4b9a-b87a-eac9f1f9f87b',
    });
  }

  static getClient(account: Partial<EbayAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new EbayAPIClient(account as EbayAccount);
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
        details.redirect_uri = this.config.redirectUri;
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

    if (token.refresh_token_expires_in) {
      token.refresh_token_expires_at = new Date(Date.now() + token.refresh_token_expires_in * 1000);
    }

    if (!token.refresh_token && grantType === 'refresh_token') {
      token.refresh_token = code;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    const client = EbayAuth.getClient({token});
    // TODO fix account method if needed
    const accountReq = await client.me();
    const account = accountReq.data.GetUserResponse.User;

    return {
      id: account.UserID,
      name: account.Email,
      email: account.Email,
      photoURL: null,
      site: account.Site,
    };
  }
}
