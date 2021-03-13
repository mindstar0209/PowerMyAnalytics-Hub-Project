import {Token} from 'simple-oauth2';
import {MailchimpAPIClient} from './mailchimp.api';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {MailchimpAuth} from './mailchimp.auth';
import {Metadata, MetadataColor} from '../base/base.metadata';
import {Provider} from '../base/base.provider';

export interface MailChimpAccount extends ProviderAccountDocument {
  metadata: {
    dc: string;
    role: string;
  };
  timezone: string;

  lists?: any[];
  campaigns?: any[];
  automations?: any[];
}

export class MailChimpProvider extends Provider<MailChimpAccount> {
  type = 'mailchimp';

  metadata: Metadata = new Metadata(this.type, 'Mailchimp', new MetadataColor('#111111', 'white'));
  auth = new MailchimpAuth(this);

  static getClient(account: Partial<MailChimpAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    const client = new MailchimpAPIClient(account.token.access_token);
    if (account.metadata && account.metadata.dc) {
      client.setDC(account.metadata.dc)
    }
    return client;
  }

  async account(token: Token) {
    const client = MailChimpProvider.getClient({token});

    const metadata = await client.metadata();
    delete metadata.login;

    const account: Partial<MailChimpAccount> = {
      id: metadata.user_id,
      name: metadata.accountname,
      email: metadata.login && metadata.login.email ? metadata.login.email : null,
      photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
      metadata
    };

    // ask for timezone
    const me = await client.me();
    account.timezone = me.account_timezone;

    return account as MailChimpAccount;
  }
}
