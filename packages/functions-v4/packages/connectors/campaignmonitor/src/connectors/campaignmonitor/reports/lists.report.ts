import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {CampaignMonitorBaseReportConfig, validateClient} from './util';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {getTodayDate} from '@pma/shared/utils/date/date';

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

    await validateClient(account, config);

    const listReport = await client.getListReport(config.list_id);

    listReport.data.date = getTodayDate();

    return listReport;
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
