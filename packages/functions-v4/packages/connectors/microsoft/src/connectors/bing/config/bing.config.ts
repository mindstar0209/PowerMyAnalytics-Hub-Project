import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {MicrosoftAccount, MicrosoftSubAccount} from '../../../microsoft.account';
import {ConfigItem} from '@pma/shared/types/connector';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';
import {accountsService} from '@pma-functions/core/src/services';

export class BingConnectorConfig extends ConnectorConfig {
  mainKeys = ['account'];

  private async getAccounts(account: MicrosoftAccount): Promise<MicrosoftSubAccount[]> {
    const client = MicrosoftAuth.getClient(account);
    const accountsInfo = await client.getAccountsInfo(account.CustomerId);

    const accounts = accountsInfo.map(async a => {
      const account = await client.getAccount(a.Id!);
      return {
        ...a,
        currency: account.CurrencyCode,
        timezone: account.TimeZone,
        autoTagType: account.AutoTagType ?? 'Inactive', // #2873
      } as MicrosoftSubAccount;
    });

    return Promise.all(accounts);
  }

  // We return *all* accounts. Their name in our database is "activeAccounts"
  private async getActiveAccounts(account: MicrosoftAccount) {
    let activeAccounts = account.activeAccounts ?? [];
    try {
      activeAccounts = await this.getAccounts(account);
      await accountsService.update(accountsService.id(account), {activeAccounts});
    } catch (e) {
      if (!account.activeAccounts) {
        throw e;
      }
    }
    return activeAccounts;
  }

  async config(account: MicrosoftAccount) {
    const activeAccounts = await this.getActiveAccounts(account);

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'account',
        displayName: 'Accounts',
        helpText: 'Select the accounts you want to report on',
        options: activeAccounts.map(a => ({label: this.adAccountName(a), value: a.Id})),
      },
    ] as ConfigItem[];
  }

  private adAccountName(adAccount: MicrosoftSubAccount) {
    return `${adAccount.Name} (${adAccount.Number})`;
  }

  getName(account: MicrosoftAccount, config: any) {
    const accounts = account.activeAccounts ?? [];
    const adAccount = accounts.find(a => a.Id === config.account);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
