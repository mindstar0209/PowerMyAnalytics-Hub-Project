import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {asyncReportDataUtil, asyncReportStatusUtil} from './util';

export interface AmazonMWSReportConfig extends ReportDataConfig {
  status?: string | string[];
}

export abstract class BaseReports extends ConnectorReport<AmazonMWSAccount, AmazonMWSReportConfig> {
  abstract type: string;
  abstract reportType: string;

  asyncPollingWait = 2000;
  isLive = false;
  isDateRangeExclusive = true;
  isBackfill = false;
  isJSON = false; // This flag is because the report sales and traffic is a JSON type and needs to be handled differently when requested.

  abstract buildData(
    res: DataResponse,
    config: AmazonMWSReportConfig,
    account: AmazonMWSAccount
  ): DataResponse | Promise<any>;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    return client.spReport(this.reportType, dateRange);
  }

  async asyncReportStatus(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any) {
    return asyncReportStatusUtil(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: AmazonMWSReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    if (this.isJSON) {
      reportStatus.isJSON = true;
    }
    const res = await asyncReportDataUtil(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }
    return this.buildData(res, config, account);
  }

  queries(account: AmazonMWSAccount) {
    return [{['account_id']: account.id}];
  }
}
