import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {CampaignMonitorBaseReportConfig, validateSubAccount} from './util';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface CampaignMonitorListsReportConfig extends CampaignMonitorBaseReportConfig {
  list_id: string;
}

export class CampaignMonitorListsReport extends LifetimeConnectorReport {
  type = 'lists';

  groupKeys = ['list_id'];

  joins = {lists_dimensions: {isUnique: true, keys: ['list_id']}};

  isQueriesOptional = true;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorListsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await validateSubAccount(account, config);

    const listReport = await client.listReport(config.list_id);

    const today = new Date();
    listReport.date = today;

    return new DataResponse(listReport);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
