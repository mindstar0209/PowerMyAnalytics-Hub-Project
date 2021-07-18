import {ConfigItem} from '../../../../../../../../shared/types/connector';
import {AccountsService} from '../../../../../../services/accounts.service';
import {MailchimpAccount, MailchimpProvider} from '../mailchimp.provider';
import {ConnectorConfig} from '@pma-functions/connectors-base/src/base.config';

export class MailchimpConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: MailchimpAccount): Promise<ConfigItem[]> {
    const client = MailchimpProvider.getClient(account);

    const [lists, campaigns, automations] = await Promise.all([client.lists(), client.campaigns(), client.automations()]);

    await AccountsService.update(this.connector.provider.id(account), {lists, campaigns, automations});

    return super.config(account);
  }
}
