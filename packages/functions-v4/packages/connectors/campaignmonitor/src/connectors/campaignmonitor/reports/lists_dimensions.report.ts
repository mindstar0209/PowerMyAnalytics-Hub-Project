import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface CampaignMonitorListsDimensionsReportConfig extends CampaignMonitorBaseDimensionsConfig {
  list_id: string;
}

export class CampaignMonitorListsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'lists_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const res = await client.getListCampaignsJourneys(config.client_id, 'lists');
    console.log('logging lists_dimensions report res', res);

    const report = res.data.map((l: any) => ({list_id: l.ListID, list_name: l.Name}));

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
