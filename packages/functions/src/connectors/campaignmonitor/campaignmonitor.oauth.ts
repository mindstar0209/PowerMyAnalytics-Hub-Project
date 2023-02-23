import * as oauth2 from 'simple-oauth2';
import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {campaignMonitorAuthenticationConfig, CampaignMonitorAuthenticationConfig} from './campaignmonitor.config';
import {CampaignMonitorSubAccount} from './campaignmonitor.connector';
import {AuthorizationError} from '../../utils/errors/errors';
import {OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {ConnectorGrantOrCredentialsOAuthProvider} from '../base/base.oauth.grant-or-credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {base64encode} from '../../../../shared/utils/base64/base64';
const md5 = require('js-md5');

export interface CampaignMonitorAccount extends ProviderAccountDocument {
  clients?: CampaignMonitorSubAccount[];
}

export class CampaignMonitorOAuthProvider extends ConnectorGrantOrCredentialsOAuthProvider<
  CampaignMonitorAccount,
  CampaignMonitorAuthenticationConfig
> {
  title = 'Campaign Monitor';
  color = {base: '#7856ff', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'campaignMonitorInstructions',
      displayName: 'Obtain your API Key',
      options: [],
    },
    {
      type: 'TEXTINPUT',
      name: 'apiKey',
      displayName: 'API Key',
      helpText: 'Your API Key',
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname',
    },
  ]);

  constructor() {
    super('campaignmonitor', campaignMonitorAuthenticationConfig);
  }

  protected async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'authorization_code',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    if (grantType === 'client_credentials') {
      return this.simpleOAuth2Client.accessToken.create({
        apiKey: code.apiKey,
        name: code.name,
      });
    } else {
      return super.getAccessToken(code, grantType, extra);
    }
  }

  async getClients(token: Token): Promise<any[]> {
    // https://www.campaignmonitor.com/api/account/#getting-your-clients
    return await this.request('clients.json', token, 'clients');
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Campaign Monitor', reqUrl, token, type, otherParams);

    let headers = {};
    if (token.apiKey) {
      // Client Credentials
      headers = {authorization: 'Basic ' + base64encode(`${token.apiKey}:x`)};
    } else {
      // User Grant
      headers = {authorization: 'Bearer ' + token.access_token};
    }

    const res = await fetch(reqUrl, {headers});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const errorDetails = json.Code + ': ' + json.Message;
      if (
        json.Message === 'Revoked OAuth Token' || // User Grant
        json.Message === 'Must supply a valid HTTP Basic Authorization header'
      ) {
        // Client Credentials
        throw new AuthorizationError(errorDetails);
      }
      throw new Error(errorDetails);
    }

    return json;
  }

  async account(token: Token) {
    if (token.apiKey) {
      // Client Credentials
      await this.getClients(token); // dummy request for checking keys
      return {
        id: md5(token.apiKey),
        name: token.name,
        email: null,
        photoURL: null,
      };
    } else {
      // User Grant
      // https://www.campaignmonitor.com/api/account/#getting-primary-contact
      const primaryReq = await this.request('primarycontact.json', token, 'profile');
      const primaryEmail = primaryReq.EmailAddress;

      // https://www.campaignmonitor.com/api/account/#getting-administrators
      const primaryDetails = await this.request('admins.json', token, 'profile', {email: primaryEmail});

      return {
        id: primaryEmail,
        name: primaryDetails.Name,
        email: primaryEmail,
        photoURL: null,
      };
    }
  }
}
