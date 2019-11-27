import {AuthenticationConfig} from '../base/base.oauth';

export interface MailChimpAuthenticationConfig extends AuthenticationConfig {
  metadataPath: string;
}

export const mailChimpAuthenticationConfig: MailChimpAuthenticationConfig = {
  clientId: '172196012118',
  clientSecret: '60404ace2ebe272a0258ecfb55643c6a2b2fff079ac20b242c',
  tokenHost: 'https://login.mailchimp.com/oauth2/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  metadataPath: 'metadata'
};

