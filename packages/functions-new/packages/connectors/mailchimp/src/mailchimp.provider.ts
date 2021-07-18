import {Token} from 'simple-oauth2';
import {MailchimpAPIClient} from './mailchimp.api';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {MailchimpAuth} from './mailchimp.auth';
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/base.metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';

export interface MailchimpAccount extends ProviderAccountDocument {
  metadata: {
    dc: string;
    role: string;
  };
  timezone: string;

  lists?: any[];
  campaigns?: any[];
  automations?: any[];
}

export class MailchimpProvider extends Provider<MailchimpAccount> {
  type = 'mailchimp';

  metadata: Metadata = new Metadata(this.type, 'Mailchimp', new MetadataColor('#111111', 'white'));
  auth = new MailchimpAuth(this);

  static getClient(account: Partial<MailchimpAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    const client = new MailchimpAPIClient(account.token.access_token);
    if (account.metadata && account.metadata.dc) {
      client.setDC(account.metadata.dc);
    }
    return client;
  }

  async account(token: Token) {
    const client = MailchimpProvider.getClient({token});

    const metadata = await client.metadata();
    delete metadata.login;

    const account: Partial<MailchimpAccount> = {
      id: metadata.user_id,
      name: metadata.accountname,
      email: metadata.login && metadata.login.email ? metadata.login.email : null,
      photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
      metadata
    };

    const me = await client.me();
    account.timezone = me.account_timezone;

    return account as MailchimpAccount;
  }
}
