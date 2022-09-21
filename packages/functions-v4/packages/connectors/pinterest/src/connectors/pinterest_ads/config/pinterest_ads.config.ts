import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';

export class PinterestAdsConnectorConfig extends ConnectorConfig {
  mainKeys = ['advertiser_id'];

  async activeAdvertisers(account: PinterestAccount) {
    const client = new PinterestAPIClient(account);

    const advertisers = await client.advertisers();
    return advertisers
      .filter((a: any) => a.status === 'ACTIVE')
      .map((account: any) => ({
        id: account.id,
        name: account.name,
        currency: account.currency,
      }));
  }

  async advertisersConfig(account: PinterestAccount): Promise<ConfigItem> {
    const advertisers = await this.activeAdvertisers(account);
    await accountsService.update(accountsService.id(account), {advertisers});

    return {
      type: 'SELECT_MULTIPLE',
      name: 'advertiser_id',
      displayName: 'Advertisers',
      helpText: 'Select the advertiser you want to report on',
      options: advertisers.map(a => ({
        label: a.name,
        value: a.id,
      })),
    };
  }

  buildAttributionWindows(): {label: string; value: string}[] {
    const days = [1, 7, 30, 60];

    const windows = [{value: '', label: 'Default (30/30/30)'}];
    for (let i = 0; i < days.length; i++) {
      for (let j = i; j < days.length; j++) {
        for (let k = j; k < days.length; k++) {
          const attribution = [days[i], days[j], days[k]].join('/');
          windows.push({value: attribution, label: attribution});
        }
      }
    }

    return windows;
  }

  attributionsConfig(): ConfigItem {
    return {
      type: 'SELECT_SINGLE',
      name: 'attributions',
      displayName: 'Conversion window (days after click / days after engage / days after view)',
      helpText: 'Select the conversion window to report on',
      integrations: {
        ga: false,
      },
      options: this.buildAttributionWindows(),
    };
  }

  conversionReportTimeConfig(): ConfigItem {
    return {
      type: 'SELECT_SINGLE',
      name: 'conversion_report_time',
      displayName: 'Conversion date for daily reporting',
      helpText: 'Select report conversion report time by',
      integrations: {
        ga: false,
      },
      options: [
        {value: '', label: 'Date of ad event (impression, click, engagement)'},
        {value: 'TIME_OF_CONVERSION', label: 'Date of conversion event'},
      ],
    };
  }

  async config(account: PinterestAccount) {
    return [await this.advertisersConfig(account), this.attributionsConfig(), this.conversionReportTimeConfig()];
  }

  getName(account: PinterestAccount, config: any) {
    const advertisers = account.advertisers || [];
    const advertiser = advertisers.find(a => a.id === config.advertiser_id);
    if (!advertiser) {
      return super.getName(account, config);
    }
    return advertiser.name;
  }
}
