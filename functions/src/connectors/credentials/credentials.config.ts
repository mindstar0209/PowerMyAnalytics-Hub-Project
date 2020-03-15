import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface CredentialsInputAuthenticationConfig extends CredentialsAuthenticationConfig {
}

export const credentialsInputAuthenticationConfig: CredentialsInputAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
};
