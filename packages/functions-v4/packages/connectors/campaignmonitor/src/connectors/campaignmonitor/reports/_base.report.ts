import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';

export interface CampaignMonitorBaseReportConfig extends ReportDataConfig {
  client_id: string;
}

export abstract class BaseCampaignMonitorReport extends ConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseReportConfig
> {}
