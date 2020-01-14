import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface QuickBooksAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  profileUrl: string;
  defaultMinorversion: number;
}

// https://developer.intuit.com/app/developer/appdetail/prod/keys?appId=djQuMTo6OGQzYmJlYTI3Yg:5b013155-f1c0-48a4-bebc-a8f1fabf45f2
// no localhost
// TODO remove comment after going live - it is a new app under Morgan account contactus@powermyanalytics.com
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
