import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig} from './_baseReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {asyncReportDataUtil, asyncReportStatusUtil, getMarketplaceReport, validateReportType} from './util';

export interface AmazonMwsDateInvariantReportConfig extends ReportDataConfig {
  marketplace_id: string;
}

export abstract class BaseDataInvariantReports extends DateInvariantConnectorReport<
  AmazonMWSAccount,
  AmazonMwsDateInvariantReportConfig
> {
  type = '';

  asyncPollingWait = 2000;
  isLive = false;
  abstract buildDataReport(res: DataResponse, config: AmazonMwsReportConfig, account: AmazonMWSAccount): DataResponse;

  async asyncReportStatus(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any) {
    return asyncReportStatusUtil(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: AmazonMwsDateInvariantReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncReportDataUtil(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }

    return this.buildDataReport(res, config, account);
  }

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMwsDateInvariantReportConfig) {
    validateReportType(config);

    return getMarketplaceReport(account, config);
  }
}
