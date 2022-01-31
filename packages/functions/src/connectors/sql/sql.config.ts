import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export type SQLAuthenticationConfig = CredentialsAuthenticationConfig;

export const sqlAuthenticationConfig: SQLAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
};

