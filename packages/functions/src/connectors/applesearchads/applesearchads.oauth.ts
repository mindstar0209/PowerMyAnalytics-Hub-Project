import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import {applesearchadsAuthenticationConfig, AppleSearchAdsAuthenticationConfig} from './applesearchads.config';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {JwtHeader} from 'jsonwebtoken';
import {CodedError} from '../../utils/errors/errors';

export interface AppleSearchAdsAccount extends ProviderAccountDocument {
  campaigns?: any[];
}

export class AppleSearchAdsOAuthProvider extends ConnectorCredentialsOAuthProvider<
  AppleSearchAdsAccount,
  AppleSearchAdsAuthenticationConfig
> {
  title = 'Apple Search Ads';
  color = {base: '#111111', contrast: 'white', beta: true};

  providerDetails = new OAuthDetailsProvider(this, [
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
        {label: this.config.publicKey, value: ''},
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
    super('applesearchads', applesearchadsAuthenticationConfig);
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

    const jwt = require('jsonwebtoken');
    return jwt.sign(payload, this.config.privateKey, {header});
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    console.info('teamId', code.teamId);
    console.info('keyId', code.keyId);

    const clientSecret = this.getClientSecret(code.teamId, code.clientId, code.keyId);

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

    const tokenDetails = await res.json();
    console.log('tokenDetails ', tokenDetails);

    const token = {
      clientSecret,
      ...tokenDetails,
    };

    // add token parameters
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(
    path: string,
    token: oauth2.Token,
    otherParams: any = {},
    orgId = '',
    method = 'GET',
    body: any = null
  ): Promise<DataResponse> {
    console.info('requesting Apple Search Ads', path, token, method, otherParams, body);

    let headers: any = {authorization: 'Bearer ' + token.access_token};
    headers = orgId ? {...headers, 'X-AP-Context': 'orgId=' + orgId} : headers;

    let res;
    let url = this.config.apiUrl + path;
    switch (method) {
      case 'GET':
        url = url + '?' + new URLSearchParams(otherParams);
        res = await fetch(url, {headers});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            ...headers,
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }
    const json = await res.json();

    if (json.error && 'errors' in json.error) {
      const error = json.error.errors[0];
      console.log('Errored in', url);
      throw new CodedError(error.messageCode, error.message);
    }

    // pagination
    const extras = [];
    if (json.pagination) {
      const totalResults = json.pagination.totalResults;
      const newOffset = otherParams.offset + json.pagination.itemsPerPage;
      if (newOffset < totalResults) {
        console.log('In pagination');
        extras.push(new PaginationComplexResponse(newOffset));
      }
    }

    return new DataResponse(json.data, extras);
  }

  async account(token: oauth2.Token) {
    // https://developer.apple.com/documentation/apple_search_ads/get_user_acl
    const userReq = await this.request('acls', token);
    const user = userReq.data[0];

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
