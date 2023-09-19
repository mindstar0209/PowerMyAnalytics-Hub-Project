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
import nodeFetch from 'node-fetch';
import {ConfigItem} from '@pma/shared/types/connector';

const taboolaCredentialsFields: ConfigItem[] = defaultCredentialsFields.concat([
  {
    type: 'INFO_LIST',
    name: 'taboolaInstructions',
    displayName: 'Ask your Taboola Account Manager for your Client ID and Client Secret.',
  },
]);

export class TaboolaAuth extends ClientCredentialsAuth<TaboolaAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, taboolaCredentialsFields);

  constructor(private fetch: any = nodeFetch) {
    super('taboola', {
      tokenHost: 'https://backstage.taboola.com',
      tokenPath: '/backstage/oauth/token',
    });
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);
    // https://developers.taboola.com/backstage-api/reference/client-credentials-flow
    const url = `${this.config.tokenHost}${this.config.tokenPath}?client_id=${code.clientId}&client_secret=${code.clientSecret}`;

    const res = await this.fetch(url, {
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body: `grant_type=${grantType}`,
      method: 'POST',
    });

    let token;
    if (!res || !res.ok) {
      try {
        token = await res.json();
      } catch (e) {
        // response is xml/html instead of json
        const text = await res.text();
        throw new Error(`Unknown error: ${text}`);
      }
      console.error(token);
      if ('error' in token) {
        throw new Error(`${token.error} - ${token.error_description}`);
      } else {
        throw new Error('Unknown error, check log for response');
      }
    } else {
      token = await res.json();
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

    const accountReq = await client.me();

    return {
      id: accountReq.data.account_id,
      name: accountReq.data.full_name,
      email: accountReq.data.username,
      photoURL: null,
    };
  }
}
