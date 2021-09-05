import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface ConstantContactV3AuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://app.constantcontact.com/pages/dma/portal/
// under morgan.jones@powermyanalytics.com login
export const constantcontactV3AuthenticationConfig: ConstantContactV3AuthenticationConfig = {
  clientId: '5ff0de65-940a-4473-a18d-a92b29364bbd',
  clientSecret: 'liBgctti5yLuJZznxf_WFA',
  tokenHost: 'https://idfed.constantcontact.com/as/',
  tokenPath: 'token.oauth2',
  authorizationHost: 'https://api.cc.email/v3/',
  authorizationPath: 'idfed',
  authScope: 'account_read+contact_data+campaign_data',
  apiUrl: 'https://api.cc.email/v3/'
};
