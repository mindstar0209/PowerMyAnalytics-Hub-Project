import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import {TheTradeDeskAuthenticationConfig, thetradedeskAuthenticationConfig} from './thetradedesk.config';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError, CodedError} from '../../utils/errors/errors';

export interface TheTradeDeskAccount extends ProviderAccountDocument {
  advertisers?: any[];
}

export class TheTradeDeskOAuthProvider extends ConnectorCredentialsOAuthProvider<
  TheTradeDeskAccount,
  TheTradeDeskAuthenticationConfig
> {
  title = 'The Trade Desk';
  color = {base: '#0099F9', contrast: 'white', beta: true};

  providerDetails = new OAuthDetailsProvider(this, [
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
    super('thetradedesk', thetradedeskAuthenticationConfig);
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    console.info('userName', code.userName);
    console.info('password', code.password);

    const url = this.config.apiUrl + 'authentication';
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
      throw new AuthorizationError('The credentials provided were invalid.');
    }

    // add token parameters
    token.expires_in = 86400; // 24 hours
    token.expires_at = new Date(Date.now() + token.expires_in * 1000); // 1 day
    token.credentials = code;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async requestSync(path: string, token: oauth2.Token, body: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      if (pagination.page) {
        body.PageStartIndex = pagination.page;
      }
      const response: DataResponse = await this.request(path, token, body);
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(path: string, token: oauth2.Token, body: any = null): Promise<DataResponse> {
    console.info('requesting The Trade Desk', path, token, body);

    const url = this.config.apiUrl + path;
    const res = await fetch(url, {
      headers: {
        'TTD-Auth': token.Token,
        'content-type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      method: 'POST',
    });

    const json = await res.json();
    // console.log(json);

    if (json.error && 'errors' in json.error) {
      const error = json.error.errors[0];
      console.log('Errored in', url);
      throw new CodedError(error.messageCode, error.message);
    }

    // TODO check pagination
    const extras = [];
    if (json.TotalFilteredCount > body.PageStartIndex) {
      const totalResults = json.TotalFilteredCount;
      const newOffset = body.PageSize + body.PageStartIndex;
      if (newOffset < totalResults) {
        console.log('In pagination');
        extras.push(new PaginationComplexResponse(newOffset));
      }
    }

    return new DataResponse(json.Result, extras);
  }

  async account(token: oauth2.Token) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-partner-query
    const partnerReq: any = await this.request('partner/query', token, {PageStartIndex: 0, PageSize: 1000});
    const partner = partnerReq.data[0];

    return {
      id: partner.PartnerId,
      name: partner.PartnerName,
      email: null,
      photoURL: null,
    };
  }
}
