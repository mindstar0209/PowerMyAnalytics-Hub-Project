import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig} from './_baseReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {asyncData, asyncStatus, getMarketplaceReport} from './util';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface AmazonMwsDateInvariantReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}

export abstract class BaseDataInvariantReports extends DateInvariantConnectorReport<
  AmazonMwsAccount,
  AmazonMwsDateInvariantReportConfig
> {
  type = '';
  reportType = '';

  asyncPollingWait = 2000;
  isCache = true;

  abstract buildDataReport(res: DataResponse, config: AmazonMwsReportConfig, account: AmazonMwsAccount): DataResponse;

  async asyncReportStatus(account: AmazonMwsAccount, dateRange: DateRange, config: any, reportInfo: any) {
    return asyncStatus(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMwsAccount,
    dateRange: DateRange,
    config: AmazonMwsDateInvariantReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncData(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }

    return this.buildDataReport(res, config, account);
  }

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsDateInvariantReportConfig) {
    return getMarketplaceReport(account, config, this.reportType);
  }

  queries(account: AmazonMwsAccount): Dictionary[] {
    return [];
  }
}
