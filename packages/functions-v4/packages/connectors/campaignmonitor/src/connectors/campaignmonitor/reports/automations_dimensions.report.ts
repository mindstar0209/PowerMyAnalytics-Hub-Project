import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
// import * as httpErrors from 'http-errors';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export type CampaignMonitorAutomationsDimensionsReportConfig = CampaignMonitorBaseDimensionsConfig & {
  journey_id: string;
};

export class CampaignMonitorAutomationsDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorAutomationsDimensionsReportConfig
> {
  type = 'automations_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(
    account: CampaignMonitorAccount,
    dateRange: DateRange,
    config: CampaignMonitorAutomationsDimensionsReportConfig
  ) {
    const client = CampaignMonitorAuth.getClient(account);

    // const adClient = (account.clients || []).find(a => a.id === config.client_id);
    // if (!adClient) {
    //   throw new httpErrors.BadRequest('Client not found');
    // }

    const res = await client.getListCampaignsJourneys(config.client_id, 'journeys');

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
