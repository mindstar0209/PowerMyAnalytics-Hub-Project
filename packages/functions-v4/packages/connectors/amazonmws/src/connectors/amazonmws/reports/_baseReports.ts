import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {amazonMWSReportTypeName} from '../constants';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {asyncData, asyncStatus} from './util';

export interface AmazonMwsReportConfig extends ReportDataConfig {
  marketplace_id?: string;
  status?: string | string[];
}

export abstract class BaseReports extends ConnectorReport<AmazonMwsAccount, AmazonMwsReportConfig> {
  type = '';

  isCache = true;
  isDateRangeExclusive = true;
  isBackfill = false;

  abstract buildDataReport(
    res: DataResponse,
    config: AmazonMwsReportConfig,
    account: AmazonMwsAccount
  ): DataResponse | Promise<any>;

  async asyncReportStatus(account: AmazonMwsAccount, dateRange: DateRange, config: any, reportInfo: any) {
    return asyncStatus(account, dateRange, config, reportInfo);
  }

  async asyncReportData(
    account: AmazonMwsAccount,
    dateRange: DateRange,
    config: AmazonMwsReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    const res = await asyncData(account, dateRange, config, reportInfo, reportStatus);
    if (res.length === 0) {
      return res;
    }
    return this.buildDataReport(res, config, account);
  }

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error(`Report type: '${config.type}' is unknown`);
    }
    const client = AmazonMwsAuth.getClient(account);
    return await client.listingsReports(config.type, dateRange);
  }

  queries(account: AmazonMwsAccount) {
    return [{['account_id']: account.id}];
  }
}
