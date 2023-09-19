import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {validateSubAccount} from './util';

export class CampaignMonitorCampaignsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'campaigns_dimensions';

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    const otherParams = {
      page: config.page ?? 1,
    };

    await validateSubAccount(account, config);

    const report = await client.getCampaigns(config.client_id, otherParams);

    return report.map((c: any) => ({
      campaign_id: c.CampaignID,
      campaign_name: c.Name,
      sent_date: c.SentDate,
      subject: c.Subject,
      WebVersionURL: c.WebVersionURL,
    }));
  }
}
