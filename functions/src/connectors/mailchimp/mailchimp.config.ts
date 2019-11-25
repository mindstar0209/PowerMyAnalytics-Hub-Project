import {AuthenticationConfig} from '../base/base.oauth';

export interface MailChimpAuthenticationConfig extends AuthenticationConfig {
  metadataPath: string;
}

export const mailChimpAuthenticationConfig: MailChimpAuthenticationConfig = {
  clientId: '979699425725',
  clientSecret: '570886b5d5929187e895bff091156ca1ea3959e100a35a75a7',
  tokenHost: 'https://login.mailchimp.com/oauth2/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  metadataPath: 'metadata'
};

