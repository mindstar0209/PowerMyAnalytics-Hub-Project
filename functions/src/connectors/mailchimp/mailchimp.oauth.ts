import {Account, ConnectorOAuthProvider} from '../base/base.oauth';
import {Token} from 'simple-oauth2';
import {mailChimpAuthenticationConfig} from './mailchimp.config';
import fetch from 'node-fetch';

export interface MailChimpAccount extends Account {
  dc: string;
  role: string;

  lists: any[];
  campaigns: any[];
  automations: any[];
}


export class MailChimpOAuthProvider extends ConnectorOAuthProvider<MailChimpAccount> {
  type = 'mailchimp';
  title = 'Mailchimp';
  color = {base: '#ffd14f', contrast: 'black'};

  constructor() {
    super('mailchimp', mailChimpAuthenticationConfig);
  }

  async account(token: Token) {
    const res = await fetch(mailChimpAuthenticationConfig.tokenHost + mailChimpAuthenticationConfig.metadataPath, {
      headers: {'Authorization': 'OAuth ' + token.access_token}
    });
    const account = await res.json();

    account.id = account.user_id;
    account.name = account.accountname;
    account.email = account.login && account.login.email ? account.login.email : null;
    return account;
  }
}
