import {ConfigItem} from '../../../../../shared/types/connector';
import {AccountsService} from '../../../services/accounts.service';
import {MailChimpAccount, MailChimpProvider} from '../mailchimp.provider';
import {ConnectorConfig} from '../../base/base.config';

export class MailchimpConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: MailChimpAccount): Promise<ConfigItem[]> {
    const client = MailChimpProvider.getClient(account);

    const [lists, campaigns, automations] = await Promise.all([client.lists(), client.campaigns(), client.automations()]);

    await AccountsService.update(this.connector.provider.id(account), {lists, campaigns, automations});

    return super.config(account);
  }
}
