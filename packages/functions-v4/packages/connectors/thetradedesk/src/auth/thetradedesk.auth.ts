import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {TheTradeDeskAccount} from '../thetradedesk.account';
import {TheTradeDeskAPIClient} from '../api/thetradedesk.api';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';

export class TheTradeDeskAuth extends ClientCredentialsAuth<TheTradeDeskAccount> {
  authDetails: AuthDetails = new AuthDetails(this.type, [
    {
      type: 'INFO_LIST',
      name: 'thetradedeskInstructions',
      displayName: 'Getting your platform API credentials',
      options: [
        {
          label: 'Please provide your platform API credentials in the Login (your username) and Password properties.',
          value: 'https://partner.thetradedesk.com/v3/portal/api/doc/Authentication#api-method',
        },
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'userName',
      displayName: 'Login',
      helpText: 'Your The Trade Desk Login username',
    },
    {
      type: 'TEXTINPUT',
      name: 'password',
      displayName: 'Password',
      helpText: 'Your The Trade Desk password',
    },
  ]);

  constructor() {
    super('thetradedesk', {
      tokenHost: 'https://api.thetradedesk.com/v3/',
      tokenPath: 'authentication',
    });
  }

  // TODO check that the refresh token works
  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('userName', code.userName);
    console.info('password', code.password);

    const url = this.config.tokenHost + this.config.tokenPath;
    const body: any = JSON.stringify({
      Login: code.userName,
      Password: code.password,
    });

    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      method: 'POST',
      body,
    });

    const token = await res.json();
    if (token === 'The credentials provided were invalid.') {
      throw new Error('The credentials provided were invalid.');
    }

    // add token parameters
    token.expires_in = 86400; // 24 hours
    token.expires_at = new Date(Date.now() + token.expires_in * 1000); // 1 day
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<TheTradeDeskAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new TheTradeDeskAPIClient(account as TheTradeDeskAccount);
  }

  async account(token: Token) {
    const client = TheTradeDeskAuth.getClient({token});
    const partner = await client.partner();

    return {
      id: partner.PartnerId,
      name: partner.PartnerName,
      email: null,
      photoURL: null,
    };
  }
}
