import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {amazonMWSReportTypeName} from '../constants';

export interface AmazonMwsFeesReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}
export class BaseListingReports extends DateInvariantConnectorReport<AmazonMwsAccount, AmazonMwsFeesReportConfig> {
  type = '';

  async buildDataReport(res: any, type: string, account: AmazonMWSAccount, config: any) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let date: any[], report: any[];
    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    if (res.length === 0) {
      return [];
    }

    // Make sure there are no shifted, bad reports resulted
    for (const datum of res) {
      const isShiftedPrice = datum.price && isNaN(datum.price);
      const isShiftedBusinessPrice = datum['Business Price'] in datum && isNaN(datum['Business Price']);
      if (isShiftedPrice || isShiftedBusinessPrice) {
        throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
      }
    }
  }

  async asyncReportStatus(account: AmazonMwsAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const client = AmazonMwsAuth.getClient(account);

    const reportStatus = await client.getReportStatus(reportInfo);
    if (reportStatus.processingStatus === 'DONE' || reportStatus.processingStatus === 'CANCELLED') {
      // CANCELLED is equal to "done no data"
      return reportStatus;
    }
    if (reportStatus.processingStatus === 'FATAL') {
      throw new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'); // #1949
    }

    return false;
  }

  async asyncReportData(
    account: AmazonMwsAccount,
    dateRange: DateRange,
    config: AmazonMwsFeesReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    if (reportStatus.processingStatus === 'CANCELLED') {
      console.info('Report has no data');
      return new DataResponse([]);
    }
    const client = AmazonMwsAuth.getClient(account);

    const res = client.reportDocument(reportStatus);
    const report: any[] = await this.buildDataReport(res, reportStatus.reportType, account, config);
  }

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsFeesReportConfig) {
    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }
    const client = AmazonMwsAuth.getClient(account);
    const report = await client.listingsReports(this.type, dateRange);

    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: AmazonMwsAccount) {
    // TODO
    /*
                const marketplaces = account.marketplaces || [];
            const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
            const configs = [{ [this.mainKey]: account.id }];
            const tasks = {};
            amazonMWSTypes.forEach(t => (tasks[t] = configs));
            const isSupported = (m, t) => {
                const s = amazonmws_config_1.amazonMWSMarketplaces[m] ? amazonmws_config_1.amazonMWSMarketplaces[m].unSupportedReports : null;
                return !s || !s.has(t);
            };
            amazonMWSListingsTypes.forEach(t => (tasks[t] = marketplaces
                .filter(m => isSupported(m, t))
                .map(c => ({
                [this.mainKey]: account.id,
                marketplace_id: c,
            })))); // single marketplace per request
            // filter out FBA reports for non-FBA sellers
            if (!isFBA) {
                Object.keys(tasks).forEach(key => {
                    if (key.indexOf('FBA') > -1) {
                        delete tasks[key];
                    }
                });
            }
            return tasks;
        */
    return [];
  }
}
