import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
// import * as httpErrors from 'http-errors';

export type CampaignMonitorListsReportConfig = CampaignMonitorBaseReportConfig & {
  list_id: string;
};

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
    console.log('logging account from report', account);
    console.log('logging config from report', config);
    const client = CampaignMonitorAuth.getClient(account);

    // console.log('logging account for the second time from report', account);
    //
    // const adClient = this.getAdClient(account, config.client_id);
    //
    // console.info('using this client', adClient);

    const today = toShortISO(new Date());

    // query one list
    // https://www.campaignmonitor.com/api/v3-3/lists/#list-stats
    const res = await client.getListsReport(config.list_id);
    console.log('logging res from lists report', res);

    res.data.length ? (res.data[0].date = today) : res.data;
    // res.data[0].date = today;
    return res;

    // return new DataResponse(report);
  }

  // getAdClient(account: CampaignMonitorAccount, config: any) {
  //
  //   console.log('logging account from base report', account);
  //   const client = (account.clients ?? []).find(a => a.id === config.client_id);
  //   console.log('logging client from base report', client);
  //   if (!client) {
  //     throw new httpErrors.BadRequest('Client not found');
  //   } else {
  //     return client;
  //   }
  // }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];
    return flatArrayList(clients.map(client => (client.lists ?? []).map(l => ({list_id: l, client_id: client.id}))));
  }
}
