import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {QuoraAccount, QuoraSubAccount} from '../../../quora.account';
import {QuoraAPIClient} from '../../../api/quora.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';

export class QuoraConnectorConfig extends ConnectorConfig {
  configMainKey = 'account_id';
  isCurrencySupported = true;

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

    let accounts = account.accounts ?? [];
    try {
      accounts = await client.accounts();
      // update database with ad accounts with list of campaigns ids
      await accountsService.update(accountsService.id(account), {accounts});
    } catch (e) {
      if (e instanceof httpErrors.Unauthorized || !account.accounts) {
        throw e;
      }
    }

    return {
      type: 'SELECT_SINGLE',
      name: 'account_id',
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map((a: any) => ({
        label: this.accountName(a),
        value: a.id,
      })),
    };
  }

  async attributionWindowsConfig(): Promise<ConfigItem> {
    const windows = this.buildAttributionWindows();

    return {
      type: 'SELECT_SINGLE',
      name: 'attribution_windows',
      displayName: 'Action Attribution Windows',
      helpText: 'Select the attribution to report on',
      integrations: {
        ga: false,
      },
      options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
    };
  }

  async config(account: QuoraAccount) {
    return [await this.accountsConfig(account), await this.attributionWindowsConfig()];
  }

  getName(account: QuoraAccount, config: any) {
    const accounts = account.accounts ?? [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.accountName(adAccount);
  }
}
