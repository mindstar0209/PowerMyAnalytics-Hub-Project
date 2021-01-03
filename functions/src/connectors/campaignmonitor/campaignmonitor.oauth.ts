import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {campaignMonitorAuthenticationConfig, CampaignMonitorAuthenticationConfig} from './campaignmonitor.config';
import {CampaignMonitorSubAccount} from './campaignmonitor.connector';
import {AuthorizationError} from '../../utils/errors/errors';

export interface CampaignMonitorAccount extends ProviderAccountDocument {
  clients?: CampaignMonitorSubAccount[];
}

export class CampaignMonitorOAuthProvider extends ConnectorGrantOAuthProvider<CampaignMonitorAccount, CampaignMonitorAuthenticationConfig> {
  title = 'Campaign Monitor';
  color = {base: '#7856ff', contrast: 'white'};

  constructor() {
    super('campaignmonitor', campaignMonitorAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Campaign Monitor', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const errorDetails = json.Code + ': ' + json.Message;
      if (json.Message === 'Revoked OAuth Token') {
        throw new AuthorizationError(errorDetails);
      }
      throw new Error(errorDetails);
    }

    return json;
  }

  async account(token: Token) {
    // https://www.campaignmonitor.com/api/account/#getting-primary-contact
    const primaryReq = await this.request('primarycontact.json', token, 'profile');
    const primaryEmail = primaryReq.EmailAddress;

    // https://www.campaignmonitor.com/api/account/#getting-administrators
    const primaryDetails = await this.request('admins.json', token, 'profile', {email: primaryEmail});

    return {
      id: primaryEmail,
      name: primaryDetails.Name,
      email: primaryEmail,
      photoURL: null
    };
  }
}
