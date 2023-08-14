import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {sql} from '@pma-functions/core/src/services';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorCampaignsReportConfig extends CampaignMonitorBaseReportConfig {
  campaign_id: string;
}

export class CampaignMonitorCampaignsReport extends BaseCampaignMonitorReport {
  type = 'campaigns';

  dateColumns = ['sent_date'];
  groupKeys = ['campaign_id'];

  joins = {campaigns_dimensions: {isUnique: true, keys: ['campaign_id']}};

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorCampaignsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const otherParams = {
      page: config.page ?? 1,
    };

    const res = await client.getCampaignsReport(config.campaign_id, otherParams);

    const report = res.at(0);

    report.date = this.today;
    report.campaign_id_helper = config.campaign_id; // campaign_id is common with campaigns and campaigns_dimensions tables, Campaigns_Sent is affected #3183

    // obtain campaign sent date (do not store during config, firebase document limit #2584)
    const campaignRaws = await this.reportHelper(config);

    if (campaignRaws.length > 0) {
      report.sent_date = campaignRaws[0].sent_date;
    } else {
      const campaigns = await client.getListCampaignsJourneys(config.client_id, this.type);

      report.sent_date = campaigns.data.Results.find((c: any) => c.CampaignID === config.campaign_id).SentDate;
    }

    delete report.WebVersionURL;
    delete report.WebVersionTextURL;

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
