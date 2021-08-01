import {MailchimpAPIClient} from '../api/mailchimp.api';
import { Token} from '@pma-functions/connectors-base/src/account.document';
import {MailchimpAuth} from '../auth/mailchimp.auth';
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {MailchimpAccount} from '../mailchimp.account';



export class MailchimpProvider extends Provider<MailchimpAccount> {
  type = 'mailchimp';

  metadata: Metadata = new Metadata(this.type, 'Mailchimp', new MetadataColor('#111111', 'white'));
  auth: MailchimpAuth = new MailchimpAuth(this.type);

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
