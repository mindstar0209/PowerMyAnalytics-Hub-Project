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

  async clients(account: CampaignMonitorAccount) {
    const clientAPI = new CampaignMonitorAPIClient(account);

    const clients = await clientAPI.getClients();

    return await Promise.all(
      clients.map(async (client: any) => {
        // https://www.campaignmonitor.com/api/clients/#getting-clients-details
        const details = await clientAPI.getClient(client.ClientID);

        const lists = (await clientAPI.getLists(client.ClientID)).map((l: any) => l.ListID);
        const campaigns = (await clientAPI.getCampaigns(client.ClientID)).map((a: any) => a.CampaignID);
        const journeys = (await clientAPI.getJourneys(client.ClientID)).map((a: any) => a.JourneyID);
        // const segments = (await this.getSegments(client.ClientID, token)).map((a: any) => a.SegmentID);

        return {
          id: client.ClientID,
          name: client.Name,
          lists,
          campaigns,
          journeys,
          segments: [], // remove unused segments because firebase doc size issue
          currency: details.BillingDetails ? details.BillingDetails.Currency : 'USD',
        };
      })
    );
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
