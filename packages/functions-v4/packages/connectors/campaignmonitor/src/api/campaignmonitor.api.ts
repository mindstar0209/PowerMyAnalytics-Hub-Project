import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {CampaignMonitorAccount, CampaignMonitorSubAccount} from '../campaignmonitor.account';
import {base64encode} from '@pma/shared/utils/base64/base64';

export class CampaignMonitorAPIClient {
  apiUrl = `https://api.createsend.com/api/v3.3/`;

  constructor(private account: CampaignMonitorAccount) {}

  private async request(path: string, otherParams?: any) {
    const reqUrl = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    const token = this.account.token;

    console.info('Requesting Campaign Monitor', reqUrl, token, otherParams);

    let headers = {};
    if (token.apiKey) {
      // Client Credentials
      headers = {authorization: 'Basic ' + base64encode(`${token.apiKey}:x`)};
    } else {
      // User Grant
      headers = {authorization: 'Bearer ' + token.access_token};
    }

    const res = await fetch(reqUrl, {headers});
    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      const errorDetails = json.Code + ': ' + json.Message;
      if (
        json.Message === 'Revoked OAuth Token' || // User Grant
        json.Message === 'Must supply a valid HTTP Basic Authorization header'
      ) {
        // Client Credentials
        throw new httpErrors.Unauthorized(errorDetails);
      }
      throw new Error(errorDetails);
    }

    // pagination
    const extras: any[] = [];
    if (json.PageNumber < json.NumberOfPages) {
      console.info('in pagination');
      extras.push(new PaginationComplexResponse(json.PageNumber + 1));
    }

    return new DataResponse(json, extras);
  }

  private async requestSync(path: string) {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(undefined);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, {
        page: pagination.page ?? 1,
      });

      data = data.concat(response.data.Results);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return new DataResponse(data);
  }

  async getClients() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-your-clients
    const res = await this.request('clients.json');

    return res.data;
  }

  async getClientDetails(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-clients-details
    const res = await this.request(`clients/${client_id}.json`);

    return res.data;
  }

  async getPrimaryContact() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-primary-contact
    const res = await this.request('primarycontact.json');

    return res.data;
  }

  async getPrimaryDetails(primaryEmail: string) {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-administrators
    const res = await this.request('admins.json', {email: primaryEmail});

    return res.data;
  }

  async getLists(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-subscriber-lists
    return this.request(`clients/${client_id}/lists.json`);
  }

  async getCampaignsSync(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-sent-campaigns-2
    return this.requestSync(`clients/${client_id}/campaigns.json`);
  }

  async getJourneys(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/journeys/
    return this.request(`clients/${client_id}/journeys.json`);
  }

  async clients(): Promise<CampaignMonitorSubAccount[]> {
    const clients = await this.getClients();
    const clientsDetails = await Promise.all(
      clients.map(async (client: any) => {
        // https://www.campaignmonitor.com/api/v3-3/clients/#getting-clients-details
        const details = await this.getClientDetails(client.ClientID);
        const lists = (await this.getLists(client.ClientID)).data.map((l: any) => l.ListID);
        const campaigns = (await this.getCampaignsSync(client.ClientID)).data.map((a: any) => a.CampaignID);
        const journeys = (await this.getJourneys(client.ClientID)).data.map((a: any) => a.JourneyID);

        return {
          id: client.ClientID,
          name: client.Name,
          lists,
          campaigns,
          journeys,
          currency: details.BillingDetails ? details.BillingDetails.Currency : 'USD',
        };
      })
    );

    return clientsDetails as CampaignMonitorSubAccount[];
  }

  async listReport(list_id: string) {
    // query one list
    // https://www.campaignmonitor.com/api/v3-3/lists/#list-stats
    const res = await this.request(`lists/${list_id}/stats.json`);

    return res.data;
  }

  async getCampaigns(client_id: string, otherParams?: any) {
    // query all campaigns
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-sent-campaigns-2
    const res = await this.request(`clients/${client_id}/campaigns.json`, {
      ...(otherParams ?? {
        page: 1,
      }),
    });

    return new DataResponse(res.data.Results, res.extras);
  }

  async campaignReport(campaign_id: string) {
    // query one campaign
    // https://www.campaignmonitor.com/api/v3-3/campaigns/#campaign-summary
    const res = await this.request(`campaigns/${campaign_id}/summary.json`);

    return res.data;
  }

  async journeyReport(journey_id: string) {
    // query one journey
    // https://www.campaignmonitor.com/api/v3-3/journeys/#getting-journey-summary
    const res = await this.request(`journeys/${journey_id}.json`);

    return new DataResponse(res.data.Emails);
  }
}
