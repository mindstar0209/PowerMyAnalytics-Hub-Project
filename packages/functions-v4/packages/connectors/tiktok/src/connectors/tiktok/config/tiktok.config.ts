import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TikTokAccount, TikTokSubAccount} from '../../../tiktok.account';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';
import {TikTokAPIClient} from '../../../api/tiktok.api';

export class TikTokConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  private adAccountName(adAccount: TikTokSubAccount) {
    return adAccount.name;
  }

  async config(account: TikTokAccount, live = false) {
    const client = new TikTokAPIClient(account);

    let advertisers = account.advertisers;
    if (live ?? !advertisers) {
      advertisers = await client.accounts();
      await accountsService.update(accountsService.id(account), {advertisers});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'account_id',
        displayName: 'Advertisers',
        helpText: 'Select the advertisers you want to report on',
        options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id})),
      } as ConfigItem,
    ];
  }

  getName(account: TikTokAccount, config: any) {
    const accounts = account.advertisers ?? [];
    const adAccount = accounts.find(a => a.id === config['account_id']);
    if (!adAccount) {
      return super.getName(account, config);
    }

    return this.adAccountName(adAccount);
  }
}
