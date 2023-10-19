import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAPIClient} from '../../../api/twitter.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {accountsService} from '@pma-functions/core/src/services';

export class TwitterConnectorConfig extends ConnectorConfig {
  async config(account: TwitterAccount) {
    const adAccounts = await this.adAccount(account);
    if (adAccounts.length) {
      await accountsService.update(accountsService.id(account), {adAccounts});
      return [
        {
          type: 'SELECT_MULTIPLE',
          name: 'account_id',
          displayName: 'AdAccount',
          helpText: 'Select the AdAccount you want to report on',
          options: adAccounts.map(a => ({label: a.name, value: a.id})),
        } as ConfigItem,
      ];
    }
    return super.config(account);
  }

  async adAccount(account: TwitterAccount) {
    const client = new TwitterAPIClient(account);

    const adAccounts = await client.accounts();

    return adAccounts.map(adAccount => ({id: adAccount.id, name: adAccount.name}));
  }
}
