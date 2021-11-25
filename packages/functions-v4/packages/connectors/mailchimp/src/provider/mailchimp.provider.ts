import {MailchimpAuth} from '../auth/mailchimp.auth';
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {MailchimpAccount} from '../mailchimp.account';


export class MailchimpProvider extends Provider<MailchimpAccount> {
  type = 'mailchimp';

  metadata: Metadata = new Metadata(this.type, 'Mailchimp', new MetadataColor('#111111', 'white'));
  auth: MailchimpAuth = new MailchimpAuth();
}
