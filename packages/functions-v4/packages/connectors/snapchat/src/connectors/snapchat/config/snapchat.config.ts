import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {SnapchatAccount} from '../../../snapchat.account';

export class SnapchatConnectorConfig extends ConnectorConfig {
  mainKeys = ['ad_account'];

  async config(account: SnapchatAccount) {
    // TODO: Add config
    const adAccounts = await this.accounts(account.token);
    await services_1.accountsService.update(this.provider.id(account), {adAccounts});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Ad Accounts',
        helpText: 'Select the ad accounts you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'conversion_type',
        displayName: 'Show conversion metrics by',
        helpText: 'Select report conversion metrics by',
        integrations: {
          ga: false,
        },
        options: Object.entries(snapchat_config_1.conversionTypeOptions).map(([value, label]) => ({
          label: label,
          value,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attribution_windows',
        displayName: 'Attribution Windows',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(snapchat_config_1.attributionWindows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  getName(account: SnapchatAccount, config: any) {
    // TODO

    const accounts = account.adAccounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
