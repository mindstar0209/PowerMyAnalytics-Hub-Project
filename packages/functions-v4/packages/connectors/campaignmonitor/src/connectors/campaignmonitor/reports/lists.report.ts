import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface CampaignMonitorListsReportConfig extends CampaignMonitorBaseReportConfig {
  list_id: string;
}

export class CampaignMonitorListsReport extends BaseCampaignMonitorReport {
  type = 'lists';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['list_id'];

  maxReportDays = Infinity;

  joins = {lists_dimensions: {isUnique: true, keys: ['list_id']}};

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorListsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const today = toShortISO(new Date());

    // query one list
    // https://www.campaignmonitor.com/api/v3-3/lists/#list-stats
    const res = await client.getListsReport(config.list_id);
    const report = res.data.map((r: any) => {
      r.date = today;
      r.list_id = config.list_id;
      return r;
    });

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
