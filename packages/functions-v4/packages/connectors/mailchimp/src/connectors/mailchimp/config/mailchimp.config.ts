import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {accountsService} from '@pma-functions/core/src/services';
import {MailchimpAccount} from '../../../mailchimp.account';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';

export class MailchimpConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: MailchimpAccount) {
    const client = MailchimpAuth.getClient(account);

    const [lists, campaigns, automations, customerJourneys] = await Promise.all([
      client.lists(),
      client.campaigns(),
      client.automations(),
      client.customerJourneys(),
    ]);

    await accountsService.update(accountsService.id(account), {lists, campaigns, automations, customerJourneys});

    return super.config(account);
  }
}
