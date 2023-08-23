import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorListsReportConfig extends CampaignMonitorBaseReportConfig {
  list_id: string;
}

export class CampaignMonitorListsReport extends BaseCampaignMonitorReport {
  type = 'lists';

  groupKeys = ['list_id'];

  joins = {lists_dimensions: {isUnique: true, keys: ['list_id']}};

  isQueriesOptional = true;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorListsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const res = await client.getListsReport(config.list_id);

    return res.map((r: any) => {
      r.date = this.today;
      r.list_id = config.list_id;
      return r;
    });
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
