import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface QuickBooksAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  profileUrl: string;
  defaultMinorversion: number;
}

// TODO add app url and add redirect URIs (wait for Morgan)
export const quickbooksAuthenticationConfig: QuickBooksAuthenticationConfig = {
  clientId: 'Q0yDXMuDFn0cxd0fwQhgHSGnBlFMci3TodVGvlThtsKpEB3MsC',
  clientSecret: 'fpDYwE3hGjHPBUvsFbr17uBYlExGsmYe7hhj5HuI',
  tokenHost: 'https://',
  tokenPath: 'oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
  authorizationPath: 'appcenter.intuit.com/connect/oauth2',
  authScope: 'com.intuit.quickbooks.accounting openid profile email phone address',
  apiUrl: 'https://quickbooks.api.intuit.com/',
  profileUrl: 'https://accounts.platform.intuit.com/',
  defaultMinorversion: 38
};
