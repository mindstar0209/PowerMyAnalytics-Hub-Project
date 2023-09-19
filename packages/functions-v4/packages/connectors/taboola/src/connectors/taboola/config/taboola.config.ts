import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TaboolaAccount} from '../../../taboola.account';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class TaboolaConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: TaboolaAccount, live = false): Promise<ConfigItem[]> {
    const accountsDictionaryByCurrency = await this.accountsDictionaryByCurrency(account);

    const accounts = this.extractAdAccounts(accountsDictionaryByCurrency);

    await accountsService.update(accountsService.id(account), {accounts: accountsDictionaryByCurrency});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.mainKeys[0],
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: Object.keys(accounts).map(a => ({label: a, value: a})),
      },
    ];
  }

  // because of firebase size limit - return Dictionary of currency -> subAccounts[] (superuser of `20,000` accounts)
  async accountsDictionaryByCurrency(account: TaboolaAccount): Promise<Dictionary<string>> {
    const client = TaboolaAuth.getClient(account);

    const accounts = await client.getAccounts();

    const currencies: Dictionary = {};
    accounts.map((a: any) => {
      const currency: string = a.currency;
      if (!currencies[currency]) {
        currencies[currency] = [];
      }
      currencies[currency].push(a.account_id);
    });
    Object.keys(currencies).forEach(currency => {
      currencies[currency] = currencies[currency].join(',');
    });

    return currencies;
  }

  extractAdAccounts(accountsDictionaryByCurrency: Dictionary<string>): Dictionary {
    const accounts: any = {};
    Object.keys(accountsDictionaryByCurrency).forEach(currency => {
      accountsDictionaryByCurrency[currency].split(',').forEach(account => {
        accounts[account] = currency;
      });
    });

    return accounts;
  }

  getName(account: TaboolaAccount, config: any) {
    const adAccount = config[this.mainKeys[0]];
    if (!adAccount) {
      return super.getName(account, config);
    }

    return adAccount;
  }
}
