import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface QuickBooksAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  profileUrl: string;
  defaultMinorversion: number;
}

// V3 new app (only 1 redirectUri per app - production) under Morgan account contactus@powermyanalytics.com
// https://developer.intuit.com/app/developer/appdetail/prod/keys?appId=djQuMTo6OGQzYmJlYTI3Yg:5b013155-f1c0-48a4-bebc-a8f1fabf45f2
export const quickbooksAuthenticationConfig: QuickBooksAuthenticationConfig = {
  clientId: 'ABDlIlq2Ab3a2AAa6YZORWS4HTyBaLKPWrWuZLxIje8BZK7Uqc',
  clientSecret: 'MTxoAOy3KpSJ70Gg58mqUSfDjew1tmu6HGjjpUha',
  tokenHost: 'https://oauth.platform.intuit.com',
  tokenPath: '/oauth2/v1/tokens/bearer',
  authorizationHost: 'https://appcenter.intuit.com',
  authorizationPath: '/connect/oauth2',
  authScope: 'com.intuit.quickbooks.accounting openid profile email phone address',
  apiUrl: 'https://quickbooks.api.intuit.com/',
  profileUrl: 'https://accounts.platform.intuit.com/',
  defaultMinorversion: 38
};

export const quickbooksInvoiceType: Dictionary<string> = {
  'Invoice': 'findInvoices',
  'SalesReceipt': 'findSalesReceipts',
};

export const quickbooksDictionary: Dictionary<string> = {
  // Portuguese
  'Atual': 'Current',
  '91 e acima': '91 and over',
};
