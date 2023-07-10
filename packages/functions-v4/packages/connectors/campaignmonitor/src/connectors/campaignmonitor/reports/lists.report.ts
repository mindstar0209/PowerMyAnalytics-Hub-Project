import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import * as httpErrors from 'http-errors';
import {CampaignMonitorBaseReportConfig} from './_base.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export type CampaignMonitorListsReportConfig = CampaignMonitorBaseReportConfig & {
  list_id: string;
};

export class CampaignMonitorListsReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorListsReportConfig
> {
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

    const adClient = (account.clients || []).find(a => a.id === config.client_id);

    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }
    const today = toShortISO(new Date());

    // query one list
    // https://www.campaignmonitor.com/api/lists/#list-stats
    const res = await client.getListsReport(config.list_id);

    res.date = today;
    const report = [res];

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];

    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
