import * as soap from 'soap';
import {Token} from 'simple-oauth2';
import {BingAuthenticationConfig, bingAuthenticationConfig} from './bing.config';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {BingSubAccount} from './bing.connector';

export interface BingAccount extends ProviderAccountDocument {
  activeAccounts?: BingSubAccount[];
}


export class MicrosoftOAuthProvider extends ConnectorGrantOAuthProvider<BingAccount, BingAuthenticationConfig> {
  title = 'Microsoft';
  color = {base: '#00ADEF', contrast: 'white', iconColors: ['#F25022', '#7FBA00', '#00A4EF', '#FFB900']};

  constructor() {
    super('bing', bingAuthenticationConfig);
  }

  async accountRequest(token: string) {
    console.info('accountRequest', token);
    const client = await soap.createClientAsync(bingAuthenticationConfig.api.customer);
    client.addSoapHeader({
      'tns:AuthenticationToken': token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken
    });

    const res = await client.GetUserAsync({});
    return res[0].User;
  }

  async account(token: Token) {
    const account = await this.accountRequest(token.access_token);
    console.log('Bing account', account);

    return {
      id: account.Id,
      name: account.Name ? (account.Name.FirstName + ' ' + account.Name.LastName) : account.UserName,
      email: account.ContactInfo && account.ContactInfo.Email ? account.ContactInfo.Email : account.UserName,
      photoURL: null
    };
  }
}
