import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {sql} from '@pma-functions/core/src/services';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {CampaignMonitorBaseReportConfig, validateClient} from './util';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {getTodayDate} from '@pma/shared/utils/date/date';

export interface CampaignMonitorCampaignsReportConfig extends CampaignMonitorBaseReportConfig {
  campaign_id: string;
}

export class CampaignMonitorCampaignsReport extends LifetimeConnectorReport {
  type = 'campaigns';

  dateColumns = ['sent_date'];
  groupKeys = ['campaign_id'];

  joins = {campaigns_dimensions: {isUnique: true, keys: ['campaign_id']}};

  isQueriesOptional = true;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorCampaignsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await validateClient(account, config);

    const campaignReport = await client.getCampaigns(config.campaign_id);

    const report = campaignReport.data;

    report.date = getTodayDate();
    report.campaign_id_helper = config.campaign_id; // campaign_id is common with campaigns and campaigns_dimensions tables, Campaigns_Sent is affected #3183

    // obtain campaign sent date (do not store during config, firebase document limit #2584)
    const campaignRows = await this.getCampaignRows(config);

    if (campaignRows.length > 0) {
      report.sent_date = campaignRows[0].sent_date;
    } else {
      const campaignsSync = await client.getCampaignsSync(config.client_id);

      report.sent_date = campaignsSync.data.find((c: any) => c.CampaignID === config.campaign_id).SentDate;
    }

    delete report.WebVersionURL;
    delete report.WebVersionTextURL;

    return new DataResponse([report]);
  }

  async getCampaignRows(config: CampaignMonitorCampaignsReportConfig) {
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
