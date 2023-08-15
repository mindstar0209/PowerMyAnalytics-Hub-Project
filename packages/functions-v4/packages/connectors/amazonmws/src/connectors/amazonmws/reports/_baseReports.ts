import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {asyncReportDataUtil, asyncReportStatusUtil, validateReportType} from './util';

export interface AmazonMwsReportConfig extends ReportDataConfig {
  marketplace_id?: string;
  status?: string | string[];
}

export abstract class BaseReports extends ConnectorReport<AmazonMWSAccount, AmazonMwsReportConfig> {
  type = '';
  reportType = '';

  asyncPollingWait = 2000;
  isLive = false;
  isDateRangeExclusive = true;
  isBackfill = false;

  abstract buildData(
    res: DataResponse,
    config: AmazonMwsReportConfig,
    account: AmazonMWSAccount
  ): DataResponse | Promise<any>;

  async asyncReportStatus(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any) {
    return asyncReportStatusUtil(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: AmazonMwsReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncReportDataUtil(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }
    return this.buildData(res, config, account);
  }

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    validateReportType(config);

    const client = AmazonMWSAuth.getClient(account);
    return client.reports(config.type, dateRange);
  }

  queries(account: AmazonMWSAccount) {
    return [{['account_id']: account.id}];
  }
}
