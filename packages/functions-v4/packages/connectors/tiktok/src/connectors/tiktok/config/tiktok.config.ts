import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TikTokAccount} from '../../../tiktok.account';

export class TikTokConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: TikTokAccount) {
    // TODO: Add config
    const advertisers = await this.accounts(account.token);
    await services_1.accountsService.update(this.provider.id(account), {advertisers});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Advertisers',
        helpText: 'Select the advertisers you want to report on',
        options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  getName(account: TikTokAccount, config: any) {
    // TODO

    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
