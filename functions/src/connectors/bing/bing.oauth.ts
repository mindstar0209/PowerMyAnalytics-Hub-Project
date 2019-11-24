import * as soap from 'soap';
import {Account, ConnectorOAuthHandler} from '../base/base.oauth';
import {Token} from 'simple-oauth2';
import {bingAuthenticationConfig} from './bing.config';

export interface BingAccount extends Account {
  activeAccounts?: any[];
}


export class BingOAuthHandler extends ConnectorOAuthHandler<BingAccount> {
  constructor() {
    super('bing', bingAuthenticationConfig);
  }

  async profileRequest(token: string) {
    console.info('profileRequest', token);
    const client = await soap.createClientAsync(bingAuthenticationConfig.api.customer);
    client.addSoapHeader({
      'tns:AuthenticationToken': token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken
    });

    const res = await client.GetUserAsync({});
    return res[0].User;
  }

  async account(token: Token) {
    const profile = await this.profileRequest(token.access_token);
    console.log('Bing profile', profile);

    return {
      id: profile.Id,
      name: profile.Name ? (profile.Name.FirstName + ' ' + profile.Name.LastName) : profile.UserName,
      email: profile.ContactInfo && profile.ContactInfo.Email ? profile.ContactInfo.Email : profile.UserName,
      photoURL: null
    };
  }
}
