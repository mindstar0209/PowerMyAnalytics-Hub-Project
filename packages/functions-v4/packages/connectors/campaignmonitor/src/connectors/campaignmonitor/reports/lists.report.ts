import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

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

    if (res.data.length) {
      res.data[0].date = this.today;
    }

    return new DataResponse(res.data);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
