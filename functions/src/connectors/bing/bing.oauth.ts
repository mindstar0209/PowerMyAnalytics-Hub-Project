import * as soap from 'soap';
import {ProviderAccount, ConnectorOAuthProvider} from '../base/base.oauth';
import {Token} from 'simple-oauth2';
import {bingAuthenticationConfig} from './bing.config';

export interface BingAccount extends ProviderAccount {
  activeAccounts?: any[];
}


export class MicrosoftOAuthProvider extends ConnectorOAuthProvider<BingAccount> {
  type = 'bing';
  title = 'Microsoft';
  color = {base: '#008373', contrast: '#008373'};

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
