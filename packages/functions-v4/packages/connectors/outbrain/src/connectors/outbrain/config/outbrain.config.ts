import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {OutbrainAccount, OutbrainSubAccount} from '../../../outbrain.account';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class OutbrainConnectorConfig extends ConnectorConfig {
  mainKeys = ['marketer_id'];
  isCurrencySupported = true;

  private adAccountName(adAccount: OutbrainSubAccount) {
    return adAccount.name;
  }

  async config(account: OutbrainAccount) {
    const client = new OutbrainAPIClient(account);

    const outbrainConversionTypeOptions: Dictionary<string> = {
      '': 'Conversion Date (Default)',
      true: 'Click Date',
    };

    const marketers = await client.marketers();
    await accountsService.update(accountsService.id(account), {marketers});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'marketer_id',
        displayName: 'Marketers',
        helpText: 'Select the marketer you want to report on',
        options: marketers.map(a => ({label: this.adAccountName(a), value: a.id})),
      } as ConfigItem,
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_type',
        displayName: 'Report conversion metrics by',
        helpText: 'Select report conversion metrics by',
        integrations: {
          ga: false,
        },
        options: Object.entries(outbrainConversionTypeOptions).map(([value, label]) => ({
          label: label,
          value,
        })),
      } as ConfigItem,
    ];
  }

  getName(account: OutbrainAccount, config: any) {
    const accounts = account.marketers || [];
    const adAccount = accounts.find(a => a.id === config.marketer_id);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
