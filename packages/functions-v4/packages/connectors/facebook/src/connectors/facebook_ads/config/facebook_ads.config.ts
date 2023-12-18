import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';

export class FacebookAdsConnectorConfig extends ConnectorConfig {
  mainKeys = ['account'];

  async config(account: FacebookAdsAccount): Promise<ConfigItem[]> {
    const client = FacebookAdsAuth.getClient(account);

    const adAccounts = await client.accounts();
    // const windows = this.buildAttributionWindows();
    await accountsService.update(accountsService.id(account), {accounts: adAccounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.mainKeys[0],
        displayName: 'Ad Accounts',
        helpText: 'Select the account you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'action_attribution_setting',
        displayName: 'Action Attribution Setting',
        helpText:
          'Select the attribution setting to report on (by default, we use your adset level attribution settings)',
        integrations: {ga: false},
        options: [
          {label: 'Default (Adset Attribution Setting)', value: ''},
          {label: 'Account Attribution Setting', value: 'account'},
        ],
      },
      {
        type: 'SELECT_SINGLE',
        name: 'is_skadnetwork_attribution',
        displayName: 'Is Campaign using SKAdNetwork?',
        helpText:
          'Flag to indicate that the campaign will be using SKAdNetwork, which also means that it will only be targeting iOS 14.x and above',
        integrations: {ga: false},
        options: [
          {label: 'Default (Get all campaigns)', value: ''},
          {label: 'Yes (only iOS14.x and above)', value: 'true'},
          {label: 'No (before iOS14.x)', value: 'false'},
        ],
      },
    ];
  }

  getName(account: FacebookAdsAccount, config: any) {
    const adAccounts = account.accounts || [];
    const adAccount = adAccounts.find(a => a.id === config[this.mainKeys[0]]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }

  private adAccountName(adAccount: any) {
    return (adAccount.business ? adAccount.business.name : adAccount.business_name || '') + ' - ' + adAccount.name;
  }
}
