import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface CartStackAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const cartstackAuthenticationConfig: CartStackAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
  apiUrl: 'https://admin.cartstack.com/secure/',
};
