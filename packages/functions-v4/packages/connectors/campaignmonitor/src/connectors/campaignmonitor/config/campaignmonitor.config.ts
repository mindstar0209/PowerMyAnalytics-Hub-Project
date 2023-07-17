import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {CampaignMonitorAccount, CampaignMonitorSubAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {accountsService} from '@pma-functions/core/src/services';
import * as httpErrors from 'http-errors';
import {ConfigItem} from '@pma/shared/types/connector';

export class CampaignMonitorConnectorConfig extends ConnectorConfig {
  mainKeys = ['client_id'];

  private accountName(account: CampaignMonitorSubAccount) {
    return account.name;
  }

  async config(account: CampaignMonitorAccount) {
    const client = new CampaignMonitorAPIClient(account);

    console.log('logging client in config method', client);
    let clients = account.clients ?? [];
    console.log('logging clients in config method', clients);
    try {
      clients = await client.clients();
      console.log('logging clients in config method after await', clients);
      await accountsService.update(accountsService.id(account), {clients});
    } catch (e) {
      if (e instanceof httpErrors.Unauthorized || !account.clients) {
        throw e;
      }
    }
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'client_id',
        displayName: 'Clients',
        helpText: 'Select the client you want to report on',
        options: clients.map(a => ({label: this.accountName(a), value: a.id})),
      } as ConfigItem,
    ];
  }

  getName(account: CampaignMonitorAccount, config: any) {
    const accounts = account.clients ?? [];
    const adAccount = accounts.find(a => a.id === config[this.mainKeys[0]]);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.accountName(adAccount);
  }
}
