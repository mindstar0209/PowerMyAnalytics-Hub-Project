import * as soap from 'soap';
import {Token} from 'simple-oauth2';
import {BingAuthenticationConfig, bingAuthenticationConfig, bingRequestOptions} from './bing.config';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {BingSubAccount} from './bing.connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface BingAccount extends ProviderAccountDocument {
  activeAccounts?: BingSubAccount[];
  CustomerId?: string;
}

export class MicrosoftOAuthProvider extends ConnectorGrantOAuthProvider<BingAccount, BingAuthenticationConfig> {
  title = 'Microsoft Advertising';
  color = {base: '#00ADEF', contrast: 'white', iconColors: ['#F25022', '#7FBA00', '#00A4EF', '#FFB900']};

  constructor() {
    super('bing', bingAuthenticationConfig);
  }

  async companyNameRequest(token: string, customerId: string) {
    console.info('companyNameRequest', token);
    const client = await soap.createClientAsync(bingAuthenticationConfig.api.customer);
    client.addSoapHeader({
      'tns:AuthenticationToken': token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
    });

    const res = await client.SearchCustomersAsync(
      {
        Predicates: [
          {
            Predicate: {
              Field: 'CustomerId',
              Operator: 'Equals',
              Value: customerId,
            },
          },
        ],
        PageInfo: {Index: 0, Size: 1000},
      },
      bingRequestOptions
    );

    return res[0].Customers.Customer[0].Name;
  }

  async accountRequest(token: string) {
    console.info('accountRequest', token);
    const client = await soap.createClientAsync(bingAuthenticationConfig.api.customer);
    client.addSoapHeader({
      'tns:AuthenticationToken': token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
    });

    const res = await client.GetUserAsync({}, bingRequestOptions);
    return res[0].User;
  }

  async account(token: Token) {
    const account = await this.accountRequest(token.access_token);
    console.info('Bing account', account);

    const additionalInfo: Dictionary = {};
    let name = account.Name ? account.Name.FirstName + ' ' + account.Name.LastName : account.UserName;
    if (account.CustomerId) {
      // try get company name as account name
      name = `${await this.companyNameRequest(token.access_token, account.CustomerId)} - ${name}`;
      additionalInfo.CustomerId = account.CustomerId;
    }

    return {
      id: account.Id,
      name,
      email: account.ContactInfo && account.ContactInfo.Email ? account.ContactInfo.Email : account.UserName,
      photoURL: null,
      ...additionalInfo,
    };
  }
}
