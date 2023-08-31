import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';

export interface CampaignMonitorCampaignsDimensionsReportConfig extends CampaignMonitorBaseDimensionsConfig {
  page: number;
}

export class CampaignMonitorCampaignsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'campaigns_dimensions';

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const res = await client.asyncCampaignsDimensionsReport(config.client_id, 'campaigns');

    return res.map((c: any) => ({
      campaign_id: c.CampaignID,
      campaign_name: c.Name,
      sent_date: c.SentDate,
      subject: c.Subject,
      WebVersionURL: c.WebVersionURL,
    }));
  }
}
