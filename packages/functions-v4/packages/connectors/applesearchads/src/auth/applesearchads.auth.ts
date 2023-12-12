import {AuthDetails, ClientCredentialsAuth} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AppleSearchAdsAccount} from '../applesearchads.account';
import {AppleSearchAdsAPIClient} from '../api/applesearchads.api';
import jwt, {JwtHeader} from 'jsonwebtoken';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';

export class AppleSearchAdsAuth extends ClientCredentialsAuth<AppleSearchAdsAccount> {
  private privateKey =
    '-----BEGIN EC PRIVATE KEY-----\n' +
    'MHcCAQEEIN80rZdB78XlauW2IMI0S4uo/gCgeAIgEBobr9294MuhoAoGCCqGSM49\n' +
    'AwEHoUQDQgAE39v235VwJ7k60ztvrJvVF21zDOReeowUWrWaf1wCpltnPIcCSXL0\n' +
    'Tc4X+UBRkM6aUdCd84CIz7OAaS6I7CwDCw==\n' +
    '-----END EC PRIVATE KEY-----\n';
  private publicKey =
    '-----BEGIN PUBLIC KEY-----\n' +
    'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE39v235VwJ7k60ztvrJvVF21zDORe\n' +
    'eowUWrWaf1wCpltnPIcCSXL0Tc4X+UBRkM6aUdCd84CIz7OAaS6I7CwDCw==\n' +
    '-----END PUBLIC KEY-----\n';

  authDetails: AuthDetails = new AuthDetails(this.type, [
    {
      type: 'INFO_LIST',
      name: 'applesearchadsInstructions',
      displayName: 'Getting your different IDs',
      options: [
        {
          label: 'In your Search Ads UI Go To Account Settings > API.',
          value:
            'https://developer.apple.com/documentation/apple_search_ads/implementing_oauth_for_the_apple_search_ads_api',
        },
        {label: 'Copy our public key, The BEGIN and END lines must be included with all the dashes', value: ''},
        {label: this.publicKey, value: ''},
        {label: 'Paste the Public key copied in the above section into the Public Key field and Click Save', value: ''},
        {label: 'A group of credentials displays, use your IDs as an input', value: ''},
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'clientId',
      displayName: 'Client Id',
      helpText: 'SEARCHADS...',
    },
    {
      type: 'TEXTINPUT',
      name: 'teamId',
      displayName: 'Team Id',
      helpText: 'SEARCHADS...',
    },
    {
      type: 'TEXTINPUT',
      name: 'keyId',
      displayName: 'Key Id',
      helpText: 'Your Key Id',
    },
  ]);

  constructor() {
    super('applesearchads', {
      tokenHost: 'https://appleid.apple.com/',
      tokenPath: 'auth/oauth2/token',
    });
  }

  static getClient(account: Partial<AppleSearchAdsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AppleSearchAdsAPIClient(account as AppleSearchAdsAccount);
  }

  private getClientSecret(teamId: string, clientId: string, keyId: string) {
    const header: JwtHeader = {
      alg: 'ES256',
      kid: keyId,
    };

    // issued at 2 hours ago, to avoid daylight savings time issues
    const issuedAt = Math.floor(Date.now() / 1000) - 7200;
    const payload = {
      iss: teamId,
      sub: clientId,
      aud: 'https://appleid.apple.com', // Must be exact string, do not change to this.config.tokenHost
      iat: issuedAt,
      exp: issuedAt + 86400 * 180, // Maximum refresh time is 180 days
    };

    console.log('Payload', payload);
    console.log(header);
    console.log(this.privateKey);

    return jwt.sign(payload, this.privateKey, {header});
  }

  protected async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    console.info('teamId', code.teamId);
    console.info('keyId', code.keyId);

    const clientSecret = this.getClientSecret(code.teamId, code.clientId, code.keyId);
    console.info(clientSecret);

    const headers = {
      Host: 'appleid.apple.com',
      'content-type': 'application/x-www-form-urlencoded',
    };
    const params = {
      grant_type: 'client_credentials',
      client_id: code.clientId,
      client_secret: clientSecret,
      scope: 'searchadsorg',
    };
    const url = this.config.tokenHost + this.config.tokenPath + '?' + new URLSearchParams(params);

    const res = await fetch(url, {
      headers,
      method: 'POST',
    });

    console.log('url', url);
    console.log('headers', headers);

    console.log('res123 ', res);

    const tokenDetails = await res.json();
    console.log('tokenDetails ', tokenDetails);

    if (!res.ok) {
      if (tokenDetails.error === 'invalid_client') {
        throw new Error('Invalid client credentials');
      }
      throw new Error(tokenDetails.error);
    }

    const token = {
      clientSecret,
      ...tokenDetails,
    };

    console.log('token123 ', token);

    // add token parameters
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async account(token: Token) {
    const client = AppleSearchAdsAuth.getClient({token});
    const user = await client.getUser();

    return {
      id: user.orgId,
      name: user.orgName,
      email: null,
      photoURL: null,
      currency: user.currency,
      timezone: user.timeZone,
    };
  }
}
