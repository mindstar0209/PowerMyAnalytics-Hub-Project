import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {CriteoAccount, CriteoSubAccount} from '../../../criteo.account';
import {accountsService} from '@pma-functions/core/src/services';
import {CriteoAPIClient} from '../../../api/criteo.api';

export class CriteoConnectorConfig extends ConnectorConfig {
  mainKeys = ['account_id'];

  private adAccountName(adAccount: CriteoSubAccount) {
    return `${adAccount.name} (${adAccount.id})`;
  }

  async config(account: CriteoAccount) {
    const client = new CriteoAPIClient(account);

    const advertisers = await client.advertisers();
    await accountsService.update(accountsService.id(account), {advertisers});
    const [cmk] = this.mainKeys;
    return [
      {
        type: 'SELECT_SINGLE' as const,
        name: cmk,
        displayName: 'Advertiser',
        helpText: 'Select the Advertiser you want to report on',
        options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  getName(account: CriteoAccount, config: any) {
    const [cmk] = this.mainKeys;

    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === Number(config[cmk]));
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
