import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TaboolaAccount} from '../../../taboola.account';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
export class TaboolaConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  async config(account: TaboolaAccount, live = false): Promise<ConfigItem[]> {
    const client = TaboolaAuth.getClient(account);

    const accounts = await client.accounts();

    const accountsDictionaryByCurrency = this.accountsByCurrencyDictionary(accounts);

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
  accountsByCurrencyDictionary(accounts: any): Dictionary<string> {
    //collecting currencies
    const currencies: Dictionary = {};
    accounts.map((a: any) => {
      const currency: string = a.currency;
      if (!currencies[currency]) {
        currencies[currency] = [];
      }
      currencies[currency].push(a.account_id);
    });
    //building currencies
    Object.keys(currencies).forEach(currency => {
      currencies[currency] = currencies[currency].join(',');
    });

    return currencies;
  }

  getName(account: TaboolaAccount, config: any) {
    const adAccount = config[this.mainKeys[0]];
    if (!adAccount) {
      return super.getName(account, config);
    }

    return adAccount;
  }
}
