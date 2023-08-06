import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {GoogleAccount} from '../google.account';
import {GoogleAPIClient} from '../api/google.api';

export class GoogleAuth extends UserGrantAuth<GoogleAccount> {
  /***
   * Authentication App:
   * https://console.developers.google.com/apis/credentials/consent/edit?project=offline-transactions&duration=P1D
   * https://console.developers.google.com/apis/credentials/oauthclient/606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com?project=offline-transactions
   * Admin Users: emails with access to the offline-transactions project
   * Can emulate redirect: Yes
   */

  constructor() {
    super('google', {
      clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      tokenHost: 'https://www.googleapis.com/oauth2/v4/',
      tokenPath: 'token',
      authorizationHost: 'https://accounts.google.com/o/oauth2/v2/',
      authorizationPath: 'auth',
      authScope:
        'profile openid email https://www.googleapis.com/auth/adwords https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtubepartner https://www.googleapis.com/auth/yt-analytics-monetary.readonly https://www.googleapis.com/auth/bigquery https://www.googleapis.com/auth/bigquery.insertdata',
    });
  }

  static getClient(account: Partial<GoogleAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new GoogleAPIClient(account as GoogleAccount);
  }

  async account(token: Token) {
    const client = GoogleAuth.getClient({token});

    const account = await client.userInfo();

    return {
      id: account.sub,
      name: account.name,
      email: account.email,
      photoURL: account.picture,
      metadata: account,
      dontOverrideTZ: false,
    };
  }
}
