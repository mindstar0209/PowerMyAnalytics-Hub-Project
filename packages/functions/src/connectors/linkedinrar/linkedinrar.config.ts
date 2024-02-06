import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface LinkedInRARAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://www.linkedin.com/developers/apps/42048444/auth
export const linkedinRARAuthenticationConfig: LinkedInRARAuthenticationConfig = {
  clientId: '78v2htnlvni36f',
  clientSecret: '8BiaUtfb6CEOCRlh',
  tokenHost: 'https://www.linkedin.com/oauth/v2/',
  tokenPath: 'accessToken',
  authorizationPath: 'enterpriseAuthorization',
  // authScope: [
  //   'r_basicprofile',
  //   'r_emailaddress',
  //   'r_ads',
  //   'r_revenue_reporting_ent',
  // ],
  apiUrl: 'https://api.linkedin.com',
};
