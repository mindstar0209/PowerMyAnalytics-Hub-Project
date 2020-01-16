import {Token} from 'simple-oauth2';
import {MailChimpAuthenticationConfig, mailChimpAuthenticationConfig} from './mailchimp.config';
import fetch from 'node-fetch';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';

export interface MailChimpAccount extends ProviderAccountDocument {
  metadata: {
    dc: string;
    role: string;
  };

  lists?: any[];
  campaigns?: any[];
  automations?: any[];
}


export class MailChimpOAuthProvider extends ConnectorGrantOAuthProvider<MailChimpAccount, MailChimpAuthenticationConfig> {
  title = 'Mailchimp';
  color = {base: '#111111', contrast: 'white'};

  constructor() {
    super('mailchimp', mailChimpAuthenticationConfig);
  }

  async account(token: Token) {
    const res = await fetch(this.config.tokenHost + this.config.metadataPath, {
      headers: {'Authorization': 'OAuth ' + token.access_token}
    });
    const metadata = await res.json();
    const account: Partial<MailChimpAccount> = {
      id: metadata.user_id,
      name: metadata.accountname,
      email: metadata.login && metadata.login.email ? metadata.login.email : null,
      photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
      metadata
    };

    return account as MailChimpAccount;
  }
}
