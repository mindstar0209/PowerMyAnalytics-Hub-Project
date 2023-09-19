import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TaboolaAccount} from '../../../taboola.account';

export class TaboolaConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: TaboolaAccount) {
    // TODO: Add config
    const accountsDictionaryByCurrency = await this.accountsDictionaryByCurrency(account.token);
    const accounts = this.accounts(accountsDictionaryByCurrency);
    await services_1.accountsService.update(this.provider.id(account), {accounts: accountsDictionaryByCurrency});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: Object.keys(accounts).map(a => ({label: a, value: a})),
      },
    ];
  }

  getName(account: TaboolaAccount, config: any) {
    // TODO

    const adAccount = config[this.configMainKey];
    if (!adAccount) {
      return super.getName(account, config);
    }
    return adAccount;
  }
}
