import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';

export class CampaignMonitorConnectorConfig extends ConnectorConfig {
  mainKeys = ['client_id'];

  async config(account: CampaignMonitorAccount) {
    // TODO: Add config
    const clients = await this.clients(account.token);
    await services_1.accountsService.update(this.provider.id(account), {clients});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Clients',
        helpText: 'Select the client you want to report on',
        options: clients.map(a => ({label: this.accountName(a), value: a.id})),
      },
    ];
  }

  getName(account: CampaignMonitorAccount, config: any) {
    // TODO

    const accounts = account.clients || [];
    const client = accounts.find(a => a.id === config[this.configMainKey]);
    if (!client) {
      return super.getName(account, config);
    }
    return this.accountName(client);
  }
}
