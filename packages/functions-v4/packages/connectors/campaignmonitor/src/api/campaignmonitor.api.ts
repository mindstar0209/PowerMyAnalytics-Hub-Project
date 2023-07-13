import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {CampaignMonitorAccount, CampaignMonitorSubAccount} from '../campaignmonitor.account';
import {base64encode} from '@pma/shared/utils/base64/base64';
import {api_version} from '../connectors/campaignmonitor/constants';

// import * as fs from "fs";

export class CampaignMonitorAPIClient {
  apiUrl = `https://api.createsend.com/api/${api_version}/`;

  constructor(private account: CampaignMonitorAccount) {}

  async request(path: string, otherParams = {}) {
    const reqUrl = this.apiUrl + path + '?' + new URLSearchParams(otherParams);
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

    console.log('logging headers from request method in API', headers);
    console.log('logging reqUrl from request method in API', reqUrl);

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

    return new DataResponse(json);
  }

  async clients(): Promise<CampaignMonitorSubAccount[]> {
    const clients = await this.getClients();
    const clientsDetails = await Promise.all(
      clients.map(async (client: any) => {
        // https://www.campaignmonitor.com/api/v3-3/clients/#getting-clients-details
        const details = await this.getClientDetails(client.ClientID);
        const lists = (await this.getListCampaignsJourneys(client.ClientID, 'lists')).map((l: any) => l.ListID);
        const campaigns = (await this.getListCampaignsJourneys(client.ClientID, 'campaigns')).Results.map(
          (a: any) => a.CampaignID
        );
        const journeys = (await this.getListCampaignsJourneys(client.ClientID, 'journeys')).map(
          (a: any) => a.JourneyID
        );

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

    console.log('logging clientsDetails from clients method in API', clientsDetails);
    return clientsDetails as CampaignMonitorSubAccount[];
  }

  async getClients() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-your-clients
    const res = await this.request('clients.json');

    return res.data;
  }

  async getPrimaryContact() {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-primary-contact
    const res = await this.request('primarycontact.json', 'profile');

    return res.data;
  }

  async getPrimaryDetails(primaryEmail: string) {
    // https://www.campaignmonitor.com/api/v3-3/account/#getting-administrators
    const res = await this.request('admins.json', {email: primaryEmail});

    return res.data;
  }

  async getClientDetails(client_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/clients/#getting-clients-details
    const res = await this.request(`clients/${client_id}.json`, 'client');

    return res.data;
  }

  // async getLists(client_id: string) {
  //   // https://www.campaignmonitor.com/api/v3-3/clients/#getting-subscriber-lists
  //   const res = await this.request(`clients/${client_id}/lists.json`, 'lists');
  //
  //   return res.data;
  // }
  //
  // async getCampaigns(client_id: string) {
  //   // https://www.campaignmonitor.com/api/v3-3/clients/#getting-sent-campaigns
  //   const res = await this.request(`clients/${client_id}/campaigns.json`, 'campaigns');
  //
  //   return res.data;
  // }
  //
  // async getJourneys(client_id: string) {
  //   // https://www.campaignmonitor.com/api/v3-3/journeys/
  //   const res = await this.request(`clients/${client_id}/journeys.json`, 'journeys');
  //
  //   return res.data;
  // }

  async getListCampaignsJourneys(client_id: string, type: string) {
    const res = await this.request(`clients/${client_id}/${type}.json`);

    return res.data;
  }

  // async getSegments(client_id: string) {
  //   // https://www.campaignmonitor.com/api/v3-3/clients/#getting-segments
  //   const res = await this.request(`clients/${client_id}/segments.json`, 'segments');
  //
  //   return res.data;
  // }

  async getListsReport(list_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/lists/#list-stats
    const res = await this.request(`lists/${list_id}/stats.json`);
    // fs.writeFileSync('./src/connectors/campaignmonitor/reports/test-assets/listsReport.json',JSON.stringify(res));

    return res.data;
  }

  async getCampaignsReport(campaign_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/campaigns/#campaign-summary
    const res = await this.request(`campaigns/${campaign_id}/summary.json`);
    // fs.writeFileSync('./src/connectors/campaignmonitor/reports/test-assets/campaignsReport.json',JSON.stringify(res));

    return res.data;
  }

  async getJourneysReport(journey_id: string) {
    // https://www.campaignmonitor.com/api/v3-3/journeys/#getting-journey-summary
    const res = await this.request(`journeys/${journey_id}.json`);
    // fs.writeFileSync('./src/connectors/campaignmonitor/reports/test-assets/journeysReport.json',JSON.stringify(res));

    return res.data;
  }

  // async getSegmentsReport(segment_id: string) {
  //   // https://www.campaignmonitor.com/api/v3-3/segments/#getting-segments-details
  //   const res = await this.request(`segments/${segment_id}/stats.json`);
  //
  //   return res.data;
  // }
}
