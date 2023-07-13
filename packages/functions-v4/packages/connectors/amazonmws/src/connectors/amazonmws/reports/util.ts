import {AmazonMwsAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsReportConfig} from './_baseReports';
import {amazonMWSReportTypeName} from '../constants';
import {AmazonMwsEstimatedFeeReportConfig} from './_baseLifeTimeReports';

export function validateReportType(config: any) {
  if (!(config.type in amazonMWSReportTypeName)) {
    throw new Error(`Report type: '${config.type}' is unknown`);
  }
}

export async function getMarketplaceReport(account: AmazonMwsAccount, config: AmazonMwsEstimatedFeeReportConfig) {
  if (config.marketplace_id) {
    const client = AmazonMwsAuth.getClient(account);
    return await client.listingsMarketplaceReport(config.type, config.marketplace_id);
  } else {
    throw new Error('Listings report must have marketplace_id');
  }
}

export async function asyncStatus(
  account: AmazonMwsAccount,
  dateRange: DateRange,
  config: AmazonMwsReportConfig,
  reportInfo: any
) {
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

export async function asyncData(
  account: AmazonMwsAccount,
  dateRange: DateRange,
  config: AmazonMwsReportConfig,
  reportInfo: string,
  reportStatus: any
): Promise<any> {
  if (reportStatus.processingStatus === 'CANCELLED') {
    console.info('Report has no data');
    return new DataResponse([]);
  }
  const client = AmazonMwsAuth.getClient(account);

  return client.downloadReport(reportStatus);
}

export function fixDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return today;
}

export function baseBuildData(res: any, config: any, account: AmazonMwsAccount) {
  // Make sure there are no shifted, bad reports resulted
  res.forEach((datum: any) => {
    const isShiftedPrice = datum.price && isNaN(datum.price);
    const isShiftedBusinessPrice = datum['Business Price'] in datum && isNaN(datum['Business Price']);
    if (isShiftedPrice || isShiftedBusinessPrice) {
      throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
    }
  });
}
