import * as oauth2 from 'simple-oauth2';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {shipStationAuthenticationConfig} from './shipstation.config';
import {AuthorizationError} from '../../utils/errors/errors';
import {ProviderAccountDocument} from '../base/account.document';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {base64encode} from '../../utils/base64/base64';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface ShipStationAccount extends ProviderAccountDocument {
  stores?: Dictionary
}

export class ShipStationOAuthProvider extends ConnectorCredentialsOAuthProvider<ShipStationAccount, shipStationAuthenticationConfig> {
  title = 'ShipStation';
  color = {base: '#000000', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'shipStationInstructions',
      displayName: 'Obtain your API Keys',
      options: [
        {
          label: 'In your site Go To Settings -> Account -> API Settings -> Generate API Keys',
          value: 'https://www.shipstation.com/docs/api/requirements/#authentication'
        },
        {
          label: 'Copy the API Key and the API Secret',
          value: ''
        }
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'apiKey',
      displayName: 'API Key'
    },
    {
      type: 'TEXTINPUT',
      name: 'apiSecret',
      displayName: 'API Secret'
    }
  ]);

  constructor() {
    super('shipstation', shipStationAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('apiKey', code.apiKey);
    console.info('apiSecret', code.apiSecret);

    const token = {
      apiKey: code.apiKey,
      apiSecret: code.apiSecret
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  isTokenExpired(token: oauth2.Token) {
    // Never expires, no need to refresh
    return false;
  }

  async request(path: string, token: oauth2.Token, type?: string, otherParams: any = {}) {
    const url = 'https://' + this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting ShipStation', url, token, otherParams);

    const authorization = base64encode(token.apiKey + ':' + token.apiSecret);
    const res = await fetch(url, {
      headers: {
        'Authorization': `Basic ${authorization}`
      }
    });

    if (res.status === 401) {
      throw new AuthorizationError(res.statusText);
    }
    const json = await res.json();

    if ('errors' in json) {
      console.error(json);
      throw new Error(json.errors);
    }

    // pagination
    const extras = [];
    const totalPages = Number(json.pages);
    if (otherParams.page < totalPages) {
      extras.push(new PaginationComplexResponse(otherParams.page + 1));
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    const req = await this.request('users', token);
    const user = req.data[0] as any;

    return {
      id: user.userId,
      name: user.name,
      email: null,
      photoURL: null,
      userName: user.userName
    };
  }
}
