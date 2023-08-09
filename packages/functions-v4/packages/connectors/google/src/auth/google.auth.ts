import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {GoogleAccount} from '../google.account';
import {GoogleAPIClient} from '../api/google.api';
import {flatArrayList} from '@pma-functions/shared/src/generator/generator';
import {CONNECTOR_AUTH_SCOPES} from '../google.connector';

export class GoogleAuth extends UserGrantAuth<GoogleAccount> {
  additionalRedirectAuthFields = {
    prompt: 'consent',
    access_type: 'offline',
  };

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
      authScope: [...new Set(flatArrayList(Object.values(CONNECTOR_AUTH_SCOPES)))].join(' '),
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
