import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';

export interface CampaignMonitorBaseReportConfig extends ReportDataConfig {
  client_id: string;
}

export abstract class BaseCampaignMonitorReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseReportConfig
> {
  type = '';
  // getClient(account: CampaignMonitorAccount, config: any) {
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

  // abstract reportData(client: any, dateRange: DateRange, config: CampaignMonitorBaseReportConfig): Promise<any>;
  //
  // async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseReportConfig) {
  //   const client = this.getClient(account, config);
  //
  //   return this.reportData(client, dateRange, config);
  // }
}
