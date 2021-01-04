import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface OutbrainAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const outbrainAuthenticationConfig: OutbrainAuthenticationConfig = {
  tokenHost: 'https://api.outbrain.com/amplify/v0.1/',
  tokenPath: 'login',
  apiUrl: 'https://api.outbrain.com/amplify/v0.1/'
};
