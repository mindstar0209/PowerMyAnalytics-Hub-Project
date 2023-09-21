import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {SnapchatAccount, SnapchatSubAccount} from '../../../snapchat.account';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {accountsService} from '@pma-functions/core/src/services';

export class SnapchatConnectorConfig extends ConnectorConfig {
  mainKeys = ['ad_account'];
  conversionTypeOptions: Dictionary<string> = {
    '': 'Conversion Time (Default)',
    impression: 'Exposure Time',
  };
  attributionWindows: Dictionary = {
    '': '28 Day Swipe + 1 Day View (Default)',
    '1_DAY,None': '1 Day Swipe',
    '7_DAY,None': '7 Day Swipe',
    '28_DAY,None': '28 Day Swipe',
    '1_DAY,1_DAY': '1 Day Swipe + 1 Day View',
    '7_DAY,1_DAY': '7 Day Swipe + 1 Day View',
    '7_DAY,7_DAY': '7 Day Swipe + 7 Day View',
    '28_DAY,7_DAY': '28 Day Swipe + 7 Day View',
    '28_DAY,28_DAY': '28 Day Swipe + 28 Day View',
  };

  async advertisersConfig(account: SnapchatAccount): Promise<ConfigItem> {
    const client = new SnapchatAPIClient(account);
    const adAccounts = await client.activeAccounts();
    await accountsService.update(accountsService.id(account), {adAccounts});
    return {
      type: 'SELECT_MULTIPLE',
      name: this.mainKeys[0],
      displayName: 'Ad Accounts',
      helpText: 'Select the ad accounts you want to report on',
      options: adAccounts.map(a => ({
        label: this.adAccountName(a),
        value: a.id,
      })),
    };
  }

  attributionsConfig(): ConfigItem {
    return {
      type: 'SELECT_SINGLE',
      name: 'conversion_type',
      displayName: 'Show conversion metrics by',
      helpText: 'Select report conversion metrics by',
      integrations: {
        ga: false,
      },
      options: Object.entries(this.conversionTypeOptions).map(([value, label]) => ({
        label: label,
        value,
      })),
    };
  }

  conversionReportTimeConfig(): ConfigItem {
    return {
      type: 'SELECT_SINGLE',
      name: 'attribution_windows',
      displayName: 'Attribution Windows',
      helpText: 'Select the attribution to report on',
      integrations: {
        ga: false,
      },
      options: Object.entries(this.attributionWindows).map(([value, label]) => ({
        label: label,
        value,
      })),
    };
  }

  async config(account: SnapchatAccount) {
    return [await this.advertisersConfig(account), this.attributionsConfig(), this.conversionReportTimeConfig()];
  }

  getName(account: SnapchatAccount, config: any) {
    const advertisers = account.adAccounts || [];
    const advertiser = advertisers.find(a => a.id === config.ad_account);
    if (!advertiser) {
      return super.getName(account, config);
    }
    return this.adAccountName(advertiser);
  }

  private adAccountName(adAccount: SnapchatSubAccount) {
    return `${adAccount.name} - ${adAccount.organization_name}`;
  }
}
