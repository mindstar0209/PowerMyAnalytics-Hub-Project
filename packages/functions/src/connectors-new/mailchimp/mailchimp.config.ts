import {GrantAuthenticationConfig} from '../../connectors/base/base.oauth.grant';

export interface MailChimpAuthenticationConfig extends GrantAuthenticationConfig {
  metadataPath: string;
}

// https://us9.admin.mailchimp.com/account/oauth2/client?id=172196012118
// Mailchimp app can only setup 1 redirect
export const mailChimpAuthenticationConfig: MailChimpAuthenticationConfig = {
  clientId: '172196012118',
  clientSecret: '60404ace2ebe272a0258ecfb55643c6a2b2fff079ac20b242c',
  tokenHost: 'https://login.mailchimp.com/oauth2/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  metadataPath: 'metadata'
};

export const mailchimpEmailCredentials = {
  token: 'e1l1Z3QUtHZKPly9rwAoHg',
  from: {
    email: 'contactus@powermyanalytics.com',
    name: 'Power My Analytics'
  }
};

export const mailchimpListRates = ['avg_sub_rate', 'avg_unsub_rate', 'target_sub_rate', 'open_rate', 'click_rate'];
