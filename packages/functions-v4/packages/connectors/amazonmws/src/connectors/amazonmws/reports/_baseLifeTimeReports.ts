import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {amazonMWSReportTypeName} from '../constants';
import {AmazonMwsReportConfig} from './_baseReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {asyncData, asyncStatus} from './util';

export interface AmazonMwsEstimatedFeeReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}
export abstract class BaseLifeTimeReports extends LifetimeConnectorReport<
  AmazonMwsAccount,
  AmazonMwsEstimatedFeeReportConfig
> {
  type = '';

  isCache = true;
  groupKeys = [''];
  maxReportDays = Infinity;
  isBackfill = false;

  abstract buildDataReport(res: DataResponse, config: AmazonMwsReportConfig, account: AmazonMwsAccount): DataResponse;

  async asyncReportStatus(
    account: AmazonMwsAccount,
    dateRange: DateRange,
    config: AmazonMwsEstimatedFeeReportConfig,
    reportInfo: any
  ) {
    return asyncStatus(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMwsAccount,
    dateRange: DateRange,
    config: AmazonMwsEstimatedFeeReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncData(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }

    return this.buildDataReport(res, config, account);
  }

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error(`Report type: '${config.type}' is unknown`);
    }
    if (config.marketplace_id) {
      const client = AmazonMwsAuth.getClient(account);
      return await client.listingsMarketplaceReport(config.type, config.marketplace_id);
    } else {
      throw new Error('Listings report must have marketplace_id');
    }
  }
}
