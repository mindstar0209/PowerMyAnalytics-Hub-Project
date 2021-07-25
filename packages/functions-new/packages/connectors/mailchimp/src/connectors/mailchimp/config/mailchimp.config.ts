import { MailchimpProvider} from '../../../provider/mailchimp.provider';
import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {accountsService} from '../../../../../../../../functions/src/services';
import {MailchimpAccount} from '../../../mailchimp.account';

export class MailchimpConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: MailchimpAccount) {
    const client = MailchimpProvider.getClient(account);

    const [lists, campaigns, automations] = await Promise.all([client.lists(), client.campaigns(), client.automations()]);

    await accountsService.update(accountsService.id(account), {lists, campaigns, automations});

    return super.config(account);
  }
}
