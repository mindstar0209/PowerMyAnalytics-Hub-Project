import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface LinkedInAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://www.linkedin.com/developers/apps/42048444/auth
export const linkedinAuthenticationConfig: LinkedInAuthenticationConfig = {
  clientId: '78v2htnlvni36f',
  clientSecret: '8BiaUtfb6CEOCRlh',
  tokenHost: 'https://www.linkedin.com/oauth/v2/',
  tokenPath: 'accessToken',
  authorizationPath: 'authorization',
  authScope: [
    'r_basicprofile',
    'r_emailaddress',
    'rw_organization_admin',
    'r_organization_social',
    'r_ads',
    'r_ads_reporting'
  ],
  apiUrl: 'https://api.linkedin.com'
};
