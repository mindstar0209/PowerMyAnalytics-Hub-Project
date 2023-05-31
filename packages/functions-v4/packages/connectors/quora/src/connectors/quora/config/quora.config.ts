import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {QuoraAccount, QuoraSubAccount} from '../../../quora.account';
import {QuoraAPIClient} from '../../../api/quora.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';

export class QuoraConnectorConfig extends ConnectorConfig {
  buildAttributionWindows() {
    const click = {
      CLICK_28_DAY: '28 Days Click (live only)',
    };
    const view = {
      VIEW_1_DAY: '1 Days View (live only)',
    };

    const windows: Dictionary<string> = {'': 'Default - 28 Days Click + 1 Days View (db support)', ...click, ...view};

    return windows;
  }

  private accountName(account: QuoraSubAccount) {
    return `${account.name} (${account.campaigns ? account.campaigns.length : 0} campaigns)`;
  }

  async accountsConfig(account: QuoraAccount): Promise<ConfigItem> {
    const client = new QuoraAPIClient(account);

    const accounts = await client.accounts(account.token);
    // await accountsService.update(this.provider.id(account), {accounts});
    // await accountsService.update(accountsService.id(account), {accounts});

    return {
      type: 'SELECT_MULTIPLE',
      name: 'advertiser_id',
      displayName: 'accounts',
      helpText: 'Select the advertiser you want to report on',
      options: accounts.map((a: any) => ({
        label: a.name,
        value: a.id,
      })),
    };
  }

  async attributionsConfig(): Promise<ConfigItem> {
    const windows = this.buildAttributionWindows();

    return {
      type: 'SELECT_SINGLE',
      name: 'attributions',
      displayName: 'Conversion window (days after click / days after engage / days after view)',
      helpText: 'Select the conversion window to report on',
      integrations: {
        ga: false,
      },
      options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
    };
  }

  async config(account: QuoraAccount) {
    return [await this.accountsConfig(account), await this.attributionsConfig()];
  }

  getName(account: QuoraAccount, config: any) {
    // TODO

    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config.id);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.accountName(adAccount);
  }
}
