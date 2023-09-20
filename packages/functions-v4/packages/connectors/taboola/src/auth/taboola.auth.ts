import {
  AuthDetails,
  ClientCredentialsAuth,
  defaultCredentialsFields,
} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TaboolaAccount} from '../taboola.account';
import {TaboolaAPIClient} from '../api/taboola.api';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {ConfigItem} from '@pma/shared/types/connector';
import fetch from 'node-fetch';

const taboolaCredentialsFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'taboolaInstructions',
    displayName: 'Ask your Taboola Account Manager for your Client ID and Client Secret.',
  },
];

export class TaboolaAuth extends ClientCredentialsAuth<TaboolaAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, taboolaCredentialsFields.concat(defaultCredentialsFields));

  constructor() {
    super('taboola', {
      tokenHost: 'https://backstage.taboola.com',
      tokenPath: '/backstage/oauth/token',
    });
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    const url = `${this.config.tokenHost}${this.config.tokenPath}?client_id=${code.clientId}&client_secret=${code.clientSecret}`;

    const res = await fetch(url, {
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
      method: 'POST',
    });

    const token = await res.json();

    if ('error' in token) {
      throw new Error(token.error + ' - ' + token.error_description);
    }

    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<TaboolaAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TaboolaAPIClient(account as TaboolaAccount);
  }

  async account(token: Token) {
    const client = TaboolaAuth.getClient({token});

    const account = await client.me();

    return {
      id: account.account_id,
      name: account.full_name,
      email: account.username,
      photoURL: null,
    };
  }
}
