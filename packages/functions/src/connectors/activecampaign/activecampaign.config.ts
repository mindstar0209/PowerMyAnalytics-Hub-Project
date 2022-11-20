import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface ActiveCampaignAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const activecampaignAuthenticationConfig: ActiveCampaignAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: '/api/3/',
};
