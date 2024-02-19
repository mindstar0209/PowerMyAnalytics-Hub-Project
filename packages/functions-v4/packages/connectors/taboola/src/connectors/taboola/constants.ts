import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export interface TaboolaBaseReportDataConfig extends ReportDataConfig {
  account_id: string;
}
