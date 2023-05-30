import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {QuoraAccount} from '../../../quora.account';

export class QuoraConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: QuoraAccount) {
    // TODO: Add config
    const accounts = await this.accounts(account.token);
    const windows = this.buildAttributionWindows();
    // update database with ad accounts with list of campaigns ids
    await services_1.accountsService.update(this.provider.id(account), {accounts});
    return [
      {
        type: 'SELECT_SINGLE',
        name: this.configMainKey,
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: this.accountName(a), value: a.id})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attribution_windows',
        displayName: 'Action Attribution Windows',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  getName(account: QuoraAccount, config: any) {
    // TODO

    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.accountName(adAccount);
  }
}
