import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

export type CampaignMonitorAutomationsReportConfig = ReportDataConfig;

export class CampaignMonitorAutomationsReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorAutomationsReportConfig
> {
  type = 'automations';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['automation_email_id'];

  maxReportDays = Infinity;

  joins = {automations_dimensions: {isUnique: true, keys: ['journey_id']}};

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorAutomationsReportConfig) {
    // const client = CampaignMonitorAuth.getClient(account);

    // TODO
    /*
            const client = (account.clients || []).find(a => a.id === config.client_id);
        if (!client) {
            throw new UnrecoverableError('Client not found');
        }
        const today = (0, date_1.toShortISO)(new Date());
        let res, report;
        switch (config.type) {
            case 'lists':
                // query one list
                // https://www.campaignmonitor.com/api/lists/#list-stats
                res = await this.provider.request(`lists/${config.list_id}/stats.json`, account.token, 'lists');
                res.date = today;
                report = [res];
                return new DataResponse(report);
            case 'segments':
                // query one segment
                // https://www.campaignmonitor.com/api/segments/#getting-segments-details
                res = await this.provider.request(`segments/${config.segment_id}.json`, account.token, 'segments');
                report = [
                    {
                        date: today,
                        list_id: res.ListID,
                        ActiveSubscribers: res.ActiveSubscribers,
                    },
                ];
                return new DataResponse(report);
            case 'campaigns':
                // query one campaign
                // https://www.campaignmonitor.com/api/campaigns/#campaign-summary
                res = await this.provider.request(`campaigns/${config.campaign_id}/summary.json`, account.token, 'campaigns');
                res.date = today;
                res.campaign_id_helper = config.campaign_id; // campaign_id is common with campaigns and campaigns_dimensions tables, Campaigns_Sent is affected #3183
                // obtain campaign sent date (do not store during config, firebase document limit #2584)
                const campaignRaws = await services_1.sql.query(`SELECT * FROM campaignmonitor_campaigns_dimensions WHERE client_id="${config.client_id}" AND campaign_id="${config.campaign_id}"`);
                if (campaignRaws.length > 0) {
                    res.sent_date = campaignRaws[0].sent_date;
                }
                else {
                    const campaigns = await this.getCampaigns(config.client_id, account.token);
                    res.sent_date = campaigns.find((c) => c.CampaignID === config.campaign_id).SentDate;
                }
                delete res.WebVersionURL;
                delete res.WebVersionTextURL;
                report = [res];
                return new DataResponse(report);
            case 'automations':
                // query one journey
                // https://www.campaignmonitor.com/api/journeys/#getting-journey-summary
                res = await this.provider.request(`journeys/${config.journey_id}.json`, account.token, 'automations');
                report = res.Emails.map((e) => {
                    e.email_id = e.EmailID;
                    delete e.EmailID;
                    e.email_name = e.Name;
                    delete e.Name;
                    return {
                        date: today,
                        automation: e,
                    };
                });
                return new DataResponse(report);
            case 'lists_dimensions':
                res = await this.getLists(config.client_id, account.token);
                report = res.map((l) => ({ list_id: l.ListID, list_name: l.Name }));
                return new DataResponse(report);
            case 'segments_dimensions':
                res = await this.getSegments(config.client_id, account.token);
                report = res.map((a) => ({
                    segment_id: a.SegmentID,
                    segment_name: a.Title,
                    list_id: a.ListID,
                }));
                return new DataResponse(report);
            case 'campaigns_dimensions':
                res = await this.getCampaigns(config.client_id, account.token);
                report = res.map((c) => ({
                    campaign_id: c.CampaignID,
                    campaign_name: c.Name,
                    sent_date: c.SentDate,
                    subject: c.Subject,
                    WebVersionURL: c.WebVersionURL,
                }));
                return new DataResponse(report);
            case 'automations_dimensions':
                res = await this.getJourneys(config.client_id, account.token);
                report = res.map((a) => ({
                    journey_id: a.JourneyID,
                    journey_name: a.Name,
                    journey_status: a.Status,
                }));
                return new DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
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
