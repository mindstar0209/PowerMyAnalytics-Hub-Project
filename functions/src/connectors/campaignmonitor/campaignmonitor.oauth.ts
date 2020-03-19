import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {campaignMonitorAuthenticationConfig, CampaignMonitorAuthenticationConfig} from './campaignmonitor.config';

export interface CampaignMonitorAccount extends ProviderAccountDocument {
  // clients?: CampaignMonitorSubAccount[];
}

export class CampaignMonitorOAuthProvider extends ConnectorGrantOAuthProvider<CampaignMonitorAccount, CampaignMonitorAuthenticationConfig> {
  title = 'Campaign Monitor (under development)';
  color = {base: '#7856ff', contrast: 'black'};

  constructor() {
    super('campaignmonitor', campaignMonitorAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, isPaging: boolean = false): Promise<DataResponse> {
    const reqUrl = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Campaign Monitor', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      throw new Error(json.Code + ': ' + json.Message);
    }

    return new DataResponse(json);
  }

  async account(token: Token) {
    const primaryReq = await this.request('primarycontact.json', token, 'profile');
    const primaryEmail = (primaryReq.data as any).EmailAddress;

    const primaryDetailsReq = await this.request('admins.json', token, 'profile', {email: primaryEmail});
    const primaryDetails = primaryDetailsReq.data as any;

    return {
      id: primaryEmail,
      name: primaryDetails.Name,
      email: primaryEmail,
      photoURL: null
    }
  }
}
