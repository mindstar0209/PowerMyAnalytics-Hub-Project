import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorCampaignsDimensionsReportConfig extends CampaignMonitorBaseDimensionsConfig {
  page: number;
}

export class CampaignMonitorCampaignsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'campaigns_dimensions';

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const otherParams = {
      page: config.page ?? 1,
    };

    const res = await client.getListCampaignsJourneys(config.client_id, 'campaigns', otherParams);

    // TODO: investigate why in one case data[0] not contains Results layer in extended tests
    const reportData = res.data[0].Results ?? res.data;

    const report = reportData.map((c: any) => ({
      campaign_id: c.CampaignID,
      campaign_name: c.Name,
      sent_date: c.SentDate,
      subject: c.Subject,
      WebVersionURL: c.WebVersionURL,
    }));

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(
      clients.map(client =>
        (client.campaigns || []).map(c => ({
          campaign_id: c,
          client_id: client.id,
        }))
      )
    );
  }
}
