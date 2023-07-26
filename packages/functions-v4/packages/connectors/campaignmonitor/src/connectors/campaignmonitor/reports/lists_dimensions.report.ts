import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
// import * as httpErrors from 'http-errors';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorListsDimensionsReportConfig extends CampaignMonitorBaseDimensionsConfig {
  client_id: string;
}

export class CampaignMonitorListsDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorListsDimensionsReportConfig
> {
  type = 'lists_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(
    account: CampaignMonitorAccount,
    dateRange: DateRange,
    config: CampaignMonitorListsDimensionsReportConfig
  ) {
    const client = CampaignMonitorAuth.getClient(account);

    // const adClient = (account.clients || []).find(a => a.id === config.client_id);
    // if (!adClient) {
    //   throw new httpErrors.BadRequest('Client not found');
    // }

    const res = await client.getListCampaignsJourneys(config.client_id, 'lists');

    return res.map((l: any) => ({list_id: l.ListID, list_name: l.Name}));

    // return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
