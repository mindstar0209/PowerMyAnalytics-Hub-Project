import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {OutbrainAccount} from '../../../outbrain.account';

export class OutbrainConnectorConfig extends ConnectorConfig {
  mainKeys = ['marketer_id'];

  async config(account: OutbrainAccount) {
    // TODO: Add config
    const marketers = await this.marketers(account.token);
    await services_1.accountsService.update(this.provider.id(account), {marketers});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Marketers',
        helpText: 'Select the marketer you want to report on',
        options: marketers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_type',
        displayName: 'Report conversion metrics by',
        helpText: 'Select report conversion metrics by',
        integrations: {
          ga: false,
        },
        options: Object.entries(outbrain_config_1.outbrainConversionTypeOptions).map(([value, label]) => ({
          label: label,
          value,
        })),
      },
    ];
  }

  getName(account: OutbrainAccount, config: any) {
    // TODO

    const accounts = account.marketers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
