import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';
import {ConfigItem} from '../../../../shared/types/connector';
import {activecampaignAuthenticationConfig, ActiveCampaignAuthenticationConfig} from './activecampaign.config';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';

export type ActiveCampaignAccount = ProviderAccountDocument;

export class ActiveCampaignOAuthProvider extends ConnectorCredentialsOAuthProvider<ActiveCampaignAccount, ActiveCampaignAuthenticationConfig> {
  title = 'ActiveCampaign (Beta)';
  color = {base: '#356ae6', contrast: 'white'};

  credentialsFields: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'activecampaignInstructions',
      displayName: 'Obtain your API URL and API Key',
      options: [
        {label: 'In your Account Go To -> My Settings -> Developer tab', value: ''},
        {label: 'Find your API URL and API key', value: ''},
        {label: 'Use them as an input.', value: ''}
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'apiURL',
      displayName: 'API URL',
      helpText: 'https://youraccountname.api-us1.com'
    },
    {
      type: 'TEXTINPUT',
      name: 'apiKey',
      displayName: 'API Key',
      helpText: 'Your API Key'
    }
  ];

  constructor() {
    super('activecampaign', activecampaignAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('apiURL', code.apiURL);
    console.info('apiKey', code.apiKey);

    let url;
    try {
      url = new URL(code.apiURL);
    } catch (e) {
      throw new BadRequestError('Invalid API URL');
    }

    const token = {
      apiURL: url.host,
      apiKey: code.apiKey,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, other_params: any = {}) {
    const url = 'https://' + token.apiURL + this.config.apiUrl + path + '?' + new URLSearchParams(other_params);

    console.info('requesting ActiveCampaign', url, token, other_params);

    let res;
    try {
      res = await fetch(url, {headers: {'Api-Token': token.apiKey}});
    } catch (e) {
      throw new BadRequestError('Invalid API URL');
    }

    const json = await res.json();

    if (!res.ok) { // TODO
      const status = json.data.status;
      const message = `${status} - ${json.message}`;
      if (json.data && status === 401) {
        throw new AuthorizationError(message);
      }
      console.error(json);
      throw new Error(message);
    }

    // pagination  // TODO
    const extras: PaginationComplexResponse[] = [];

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    // TODO ask for dummy report to validate keys
    // await this.request('settings', token);

    const accountName = token.apiURL.split('.')[0];
    return {
      id: accountName,
      name: accountName,
      email: null,
      photoURL: null
    };
  }
}
