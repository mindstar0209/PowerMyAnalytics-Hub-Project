import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import * as httpErrors from 'http-errors';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';

export type CampaignMonitorCampaignsDimensionsReportConfig = CampaignMonitorBaseDimensionsConfig;

export class CampaignMonitorCampaignsDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorCampaignsDimensionsReportConfig
> {
  type = 'campaigns_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(
    account: CampaignMonitorAccount,
    dateRange: DateRange,
    config: CampaignMonitorCampaignsDimensionsReportConfig
  ) {
    const client = CampaignMonitorAuth.getClient(account);

    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }

    const res = await client.getListCampaignsJourneys(config.client_id, 'campaigns');

    const report = res.map((c: any) => ({
      campaign_id: c.CampaignID,
      campaign_name: c.Name,
      sent_date: c.SentDate,
      subject: c.Subject,
      WebVersionURL: c.WebVersionURL,
    }));

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    // TODO
    /*
            const clients = account.clients || [];
        const tasks = {};
        // dimensions tasks
        const configs = clients.map(a => ({ client_id: a.id }));
        campaignmonitor_config_1.CampaignMonitorDimensionsReports.forEach(t => (tasks[t] = configs));
        // reports tasks
        tasks.lists = clients
            .map(client => (client.lists || []).map(l => ({ list_id: l, client_id: client.id })))
            .reduce((a, b) => a.concat(b), []);
        // tasks.segments = clients.map(client => (client.segments || []).map(s => ({segment_id: s, client_id: client.id})))
        //   .reduce((a: any[], b: any[]) => a.concat(b), []);
        tasks.campaigns = clients
            .map(client => (client.campaigns || []).map(c => ({ campaign_id: c, client_id: client.id })))
            .reduce((a, b) => a.concat(b), []);
        tasks.automations = clients
            .map(client => (client.journeys || []).map(j => ({ journey_id: j, client_id: client.id })))
            .reduce((a, b) => a.concat(b), []);
        return tasks;
    */
    return [];
  }
}
