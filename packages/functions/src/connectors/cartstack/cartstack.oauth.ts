import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CartStackAuthenticationConfig, cartstackAuthenticationConfig} from './cartstack.config';
import {AuthorizationError} from '../../utils/errors/errors';
import {DataResponse} from '../base/data-response/data-response';

export type CartStackAccount = ProviderAccountDocument;

export class CartStackOAuthProvider extends ConnectorCredentialsOAuthProvider<
  CartStackAccount,
  CartStackAuthenticationConfig
> {
  title = 'CartStack';
  color = {base: '#52527a', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'cartstackInstructions',
      displayName: 'Obtain your encrypted Site ID and API Key',
      options: [
        {label: 'Go To account setup page', value: 'https://admin.cartstack.com/setup'},
        {label: 'Click on the "Site ID / API Key" button on the right sidebar of the settings page.', value: ''},
        {label: 'From here you can copy the Site ID and generate a new API key.', value: ''},
        {label: 'Use them as an input.', value: ''},
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'siteId',
      displayName: 'Site ID',
      helpText: 'Your Site ID',
    },
    {
      type: 'TEXTINPUT',
      name: 'apiKey',
      displayName: 'API Key',
      helpText: 'Your API Key',
    },
  ]);

  constructor() {
    super('cartstack', cartstackAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('siteId', code.siteId);
    console.info('apiKey', code.apiKey);

    const token = {
      site_id: code.siteId,
      api_key: code.apiKey,
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, other_params: any = {}) {
    const urlParams = {
      siteid: token.site_id,
      apikey: token.api_key,
      ...other_params,
    };
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(urlParams);

    console.info('requesting CartStack', url, token, other_params);

    const res = await fetch(url);

    const json = await res.json();

    if ('resp' in json && json.resp === 'ERROR') {
      if (
        json.err_txt === 'Invalid Site ID' ||
        json.err_txt === 'Invalid Site ID or Site is not Active' ||
        json.err_txt === 'Invalid API Key or Site not active'
      ) {
        throw new AuthorizationError(json.err_txt);
      }
      console.error(json);
      throw new Error(json.err_txt);
    }

    return new DataResponse(json);
  }

  async account(token: oauth2.Token) {
    // ask for dummy report to get site url and validate keys
    const req = await this.request('cartstack_api_dashboardstats.php', token, {
      days: 1,
    });
    const res = req.data;

    return {
      id: token.site_id,
      name: res.site.URL,
      email: null,
      photoURL: null,
    };
  }
}
