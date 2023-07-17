import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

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

    // const adClient = (account.clients || []).find(a => a.id === config.client_id);
    // if (!adClient) {
    //   throw new httpErrors.BadRequest('Client not found');
    // }

    const res = await client.getListCampaignsJourneys(config.client_id, 'campaigns');

    console.log('logging res from campaigns report', res);
    const report = res.data.Results.map((c: any) => ({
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
