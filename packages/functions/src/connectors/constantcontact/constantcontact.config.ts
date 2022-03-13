import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface ConstantContactAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://app.constantcontact.com/pages/dma/portal/
// under morgan.jones@powermyanalytics.com login
export const constantcontactAuthenticationConfig: ConstantContactAuthenticationConfig = {
  clientId: '5ff0de65-940a-4473-a18d-a92b29364bbd',
  clientSecret: 'liBgctti5yLuJZznxf_WFA',
  tokenHost: 'https://idfed.constantcontact.com/as/',
  tokenPath: 'token.oauth2',
  authorizationHost: 'https://api.cc.email/v3/',
  authorizationPath: 'idfed',
  authScope: 'account_read+contact_data+campaign_data',
  apiUrl: 'https://api.cc.email/v3/'
};

// TODO replace with new app config after updating the clients https://github.com/Power-My-Analytics/issues/issues/2676#issuecomment-1066057651
// export const constantcontactAuthenticationConfig: ConstantContactAuthenticationConfig = {
//   clientId: '5ff0de65-940a-4473-a18d-a92b29364bbd',
//   clientSecret: '4wLQ5rg04OpbJO9L2eiLtQ',
//   tokenHost: 'https://authz.constantcontact.com/oauth2/default/v1/',
//   tokenPath: 'token',
//   authorizationPath: 'authorize',
//   authScope: 'account_read+contact_data+campaign_data+offline_access',
//   apiUrl: 'https://api.cc.email/v3/'
// };