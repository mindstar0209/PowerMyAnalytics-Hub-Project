import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface TheTradeDeskAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const thetradedeskAuthenticationConfig: TheTradeDeskAuthenticationConfig = {
  tokenHost: 'https://api.thetradedesk.com/v3/',
  tokenPath: 'authentication',
  apiUrl: 'https://api.thetradedesk.com/v3/',
};
