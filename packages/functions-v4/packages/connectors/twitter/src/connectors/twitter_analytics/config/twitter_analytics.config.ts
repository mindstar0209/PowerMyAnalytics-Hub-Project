import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAPIClient} from '../../../api/twitter.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {accountsService} from '@pma-functions/core/src/services';

export class TwitterConnectorConfig extends ConnectorConfig {
  async config(account: TwitterAccount) {
    const adAccounts = await this.adAccounts(account);
    if (adAccounts.length) {
      await accountsService.update(accountsService.id(account), {adAccounts});
      return [
        {
          type: 'SELECT_MULTIPLE',
          name: 'account_id',
          displayName: 'AdAccounts',
          helpText: 'Select the Ad account you want to report on',
          options: adAccounts.map(a => ({label: a.name, value: a.id})),
        } as ConfigItem,
      ];
    }
    return super.config(account);
  }

  async adAccounts(account: TwitterAccount) {
    const client = new TwitterAPIClient(account);

    const adAccounts = (await client.accounts()).filter(
      account => account.approval_status === 'ACCEPTED' || account.approval_status === 'PAUSED'
    );

    return adAccounts.map(adAccount => ({id: adAccount.id, name: adAccount.name}));
  }
}
