import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export type PayPalAuthenticationConfig = CredentialsAuthenticationConfig;

export const paypalAuthenticationConfig: PayPalAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
};
