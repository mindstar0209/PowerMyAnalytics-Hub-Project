import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export type CampaignMonitorAutomationsDimensionsReportConfig = CampaignMonitorBaseDimensionsConfig & {
  journey_id: string;
};

export class CampaignMonitorAutomationsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'automations_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const res = await client.getListCampaignsJourneys(config.client_id, 'journeys');
    console.log('logging automations_dimensions report res', res);

    const report = res.data.map((a: any) => ({
      journey_id: a.JourneyID,
      journey_name: a.Name,
      journey_status: a.Status,
    }));

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients || [];

    return flatArrayList(
      clients.map(client => (client.journeys || []).map(j => ({journey_id: j, client_id: client.id})))
    );
  }
}
