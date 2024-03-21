import {DateRange} from '@pma/shared/interfaces/date-range';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSByMarketplaceReportConfig, asyncReportDataUtil, asyncReportStatusUtil} from './util';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSReportConfig} from './_amazonMWSBaseReports';

export abstract class BaseLifeTimeReports extends LifetimeConnectorReport<
  AmazonMWSAccount,
  AmazonMWSByMarketplaceReportConfig
> {
  abstract type: string;
  abstract reportType: string;

  asyncPollingWait = 19000;
  isLive = false;
  abstract groupKeys: string[];
  maxReportDays = Infinity;
  isBackfill = false;

  abstract buildData(res: DataResponse, config: AmazonMWSReportConfig, account: AmazonMWSAccount): DataResponse;

  async asyncReportStatus(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: AmazonMWSByMarketplaceReportConfig,
    reportInfo: any
  ) {
    return asyncReportStatusUtil(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: any,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncReportDataUtil(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }

    return this.buildData(res, config, account);
  }

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    return client.spByMarketplaceReport(this.reportType, config.marketplace_id);
  }
}
