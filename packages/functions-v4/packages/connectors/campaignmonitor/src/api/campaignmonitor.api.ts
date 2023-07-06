import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {CampaignMonitorAccount} from '../campaignmonitor.account';
import {base64encode} from '@pma/shared/utils/base64/base64';

export class CampaignMonitorAPIClient {
  apiUrl = 'https://api.createsend.com/api/v3.3/';

  constructor(private account: CampaignMonitorAccount) {}

  async request(path: string, type?: string, otherParams = {}) {
    const reqUrl = this.apiUrl + path + '?' + new URLSearchParams(otherParams);
    const token = this.account.token;
    console.info('Requesting Campaign Monitor', reqUrl, token, type, otherParams);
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

    console.log('logging Campaign Monitor response from request as json', json);
    return new DataResponse(json);
  }

  async getClient(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-clients-details
    const res = await this.request(`clients/${client_id}.json`, 'client');

    return res.data;
  }

  async getClients() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-your-clients
    const res = await this.request('clients.json', 'clients');

    return res.data.map((client: any) => ({name: client.Name, id: client.ClientID}));
  }

  async getPrimaryContact() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-primary-contact
    const res = await this.request('primarycontact.json', 'profile');

    return res.data;
  }

  async getPrimaryDetails(primaryEmail: string) {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-administrators
    const res = await this.request('admins.json', 'profile', {email: primaryEmail});

    return res.data;
  }

  async getLists(client_id: string) {
    // https://www.campaignmonitor.com/api/clients/#getting-subscriber-lists
    const res = await this.request(`clients/${client_id}/lists.json`, 'lists');

    return res.data;
  }

  async getCampaigns(client_id: string) {
    // https://www.campaignmonitor.com/api/clients/#getting-sent-campaigns
    const res = await this.request(`clients/${client_id}/campaigns.json`, 'campaigns');

    return res.data;
  }

  async getJourneys(client_id: string) {
    // https://www.campaignmonitor.com/api/journeys/
    const res = await this.request(`clients/${client_id}/journeys.json`, 'journeys');

    return res.data;
  }

  async getSegments(client_id: string) {
    // https://www.campaignmonitor.com/api/clients/#getting-segments
    const res = await this.request(`clients/${client_id}/segments.json`, 'segments');

    return res.data;
  }

  async getListsReport(list_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/lists/#list-stats
    const res = await this.request(`lists/${list_id}/stats.json`);

    return res.data;
  }

  async getSegmentsReport(segment_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/segments/#getting-segments-details
    const res = await this.request(`segments/${segment_id}/stats.json`, 'segments');

    return res.data;
  }

  async getCampaignsReport(campaign_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/campaigns/#campaign-summary
    const res = await this.request(`campaigns/${campaign_id}/stats.json`, 'campaigns');

    return res.data;
  }
}
