import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface ShareASaleAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const shareASaleAuthenticationConfig: ShareASaleAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'https://api.shareasale.com/w.cfm',
};
