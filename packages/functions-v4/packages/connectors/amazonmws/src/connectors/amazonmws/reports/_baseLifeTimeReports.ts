import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {amazonMWSReportTypeName} from '../constants';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface AmazonMwsEstimatedFeeReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}
export class BaseLifeTimeReports extends LifetimeConnectorReport<AmazonMwsAccount, AmazonMwsEstimatedFeeReportConfig> {
  type = '';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['account_id', 'seller_sku', 'marketplace_id'];

  maxReportDays = Infinity;

  buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    // Make sure there are no shifted, bad reports resulted
    res.forEach((datum: any) => {
      const isShiftedPrice = datum.price && isNaN(datum.price);
      const isShiftedBusinessPrice = datum['Business Price'] in datum && isNaN(datum['Business Price']);
      if (isShiftedPrice || isShiftedBusinessPrice) {
        throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
      }
    });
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
    config: AmazonMwsEstimatedFeeReportConfig,
    reportInfo: string,
    reportStatus: any
  ): Promise<any> {
    if (reportStatus.processingStatus === 'CANCELLED') {
      console.info('Report has no data');
      return new DataResponse([]);
    }
    const client = AmazonMwsAuth.getClient(account);

    const res = await client.downloadReport(reportStatus);

    if (res.length === 0) {
      return [];
    }
    return this.buildDataReport(res, config, account);
  }

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }
    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }
    if (config.marketplace_id) {
      const client = AmazonMwsAuth.getClient(account);
      return await client.listingsMarketplaceReport(this.type, config.marketplace_id);
    } else {
      throw new Error('Listings report must have marketplace_id');
    }
  }

  queries(account: AmazonMwsAccount): Dictionary[] {
    return [];
  }
}
