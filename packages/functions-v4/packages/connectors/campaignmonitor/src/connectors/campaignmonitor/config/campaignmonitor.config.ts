import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {CampaignMonitorAccount, CampaignMonitorSubAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {ConfigItem} from '@pma/shared/types/connector';

export class CampaignMonitorConnectorConfig extends ConnectorConfig {
  mainKeys = ['client_id'];

  private accountName(adAccount: CampaignMonitorSubAccount) {
    return `${adAccount.name} (${adAccount.id})`;
  }

  async config(account: CampaignMonitorAccount) {
    const client = new CampaignMonitorAPIClient(account);

    let clients = account.clients ?? [];
    try {
      clients = await client.getClients();
      await accountsService.update(accountsService.id(account), {clients});
    } catch (e) {
      if (e instanceof httpErrors.Unauthorized || !account.clients) {
        throw e;
      }
    }
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.mainKeys[0],
        displayName: 'Clients',
        helpText: 'Select the client you want to report on',
        options: clients.map(a => ({label: this.accountName(a), value: a.id})),
      } as ConfigItem,
    ];
  }

  getName(account: CampaignMonitorAccount, config: any) {
    // TODO

    const accounts = account.clients ?? [];
    const adAccount = accounts.find(a => a.id === config[this.mainKeys[0]]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.accountName(adAccount);
  }
}
