import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseReportConfig} from './_base.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {sql} from '@pma-functions/core/src/services';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorCampaignsReportConfig extends CampaignMonitorBaseReportConfig {
  campaign_id: string;
}

export class CampaignMonitorCampaignsReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorCampaignsReportConfig
> {
  type = 'campaigns';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['sent_date']; // TODO remove if default
  groupKeys = ['campaign_id'];

  maxReportDays = Infinity;

  joins = {campaigns_dimensions: {isUnique: true, keys: ['campaign_id']}};

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorCampaignsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    // const adClient = (account.clients || []).find(a => a.id === config.client_id);
    // if (!adClient) {
    //   throw new httpErrors.BadRequest('Client not found');
    // }

    const today = toShortISO(new Date());

    // query one campaign
    // https://www.campaignmonitor.com/api/campaigns/#campaign-summary
    const res = await client.getCampaignsReport(config.campaign_id);

    const report = res.data[0];
    report.date = today;
    report.campaign_id_helper = config.campaign_id; // campaign_id is common with campaigns and campaigns_dimensions tables, Campaigns_Sent is affected #3183

    // obtain campaign sent date (do not store during config, firebase document limit #2584)
    const campaignRaws = await this.reportHelper(config);

    if (campaignRaws.length > 0) {
      report.sent_date = campaignRaws[0].sent_date;
    } else {
      const campaigns = await client.getListCampaignsJourneys(config.client_id, this.type);

      console.log('logging config.campaign_id from report method in campaigns.report.ts', config.campaign_id);
      report.sent_date = campaigns.Results.find((c: any) => c.CampaignID === config.campaign_id).SentDate;
    }

    delete report.WebVersionURL;
    delete report.WebVersionTextURL;

    // const report = res.data[0];

    return new DataResponse([report]);
  }

  async reportHelper(config: CampaignMonitorCampaignsReportConfig) {
    return await sql.query(
      `SELECT * FROM campaignmonitor_campaigns_dimensions WHERE client_id="${config.client_id}" AND campaign_id="${config.campaign_id}"`
    );
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];

    return flatArrayList(
      clients.map(client => (client.campaigns ?? []).map(c => ({campaign_id: c, client_id: client.id})))
    );
  }
}
