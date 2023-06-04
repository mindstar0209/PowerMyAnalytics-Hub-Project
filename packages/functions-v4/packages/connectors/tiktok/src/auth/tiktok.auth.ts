import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TikTokAccount} from '../tiktok.account';
import {TikTokAPIClient} from '../api/tiktok.api';
import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';

export const tokenHost = 'https://business-api.tiktok.com/';
export const clientId = '1665910255785989';

export class TikTokAuth extends UserGrantAuth<TikTokAccount> {
  /***
   * Authentication App: https://ads.tiktok.com/marketing_api/apps/1665910255785989
   * Admin Users: morgan.jones@powermyanalytics.com
   * Can emulate redirect: No
   */
  //https://ads.tiktok.com/marketing_api/apps/1665910255785989?rid=w74wpx0i71
  constructor() {
    super('tiktok', {
      clientId,
      clientSecret: process.env.TIKTOK_CLIENT_SECRET!,
      tokenHost,
      tokenPath: 'open_api/v1.3/oauth2/access_token/',
      authorizationHost: 'https://ads.tiktok.com/',
      authorizationPath: 'marketing_api/auth',
      authScope: '[1,2,3,4]',
    });
  }

  static getClient(account: Partial<TikTokAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TikTokAPIClient(account as TikTokAccount);
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    const authCode = extra.query.auth_code;
    console.info(authCode);

    const body = {
      secret: this.config.clientSecret,
      app_id: this.config.clientId,
      auth_code: authCode,
    };

    const res = await fetch(this.config.tokenHost + this.config.tokenPath, {
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      method: 'POST',
    });
    const json = await res.json();

    delete json.data.advertiser_ids;

    const token: oauth2.Token = json.data;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    const client = TikTokAuth.getClient({token});
    const req = await client.me();
    // https://ads.tiktok.com/marketing_api/docs?id=1739665513181185
    const account = req.data;
    return {
      id: account.core_user_id,
      name: account.display_name,
      email: account.email,
      photoURL: null,
    };
  }
}
