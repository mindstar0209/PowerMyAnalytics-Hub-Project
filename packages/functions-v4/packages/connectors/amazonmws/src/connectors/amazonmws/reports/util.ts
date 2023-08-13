import {AmazonMwsAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {Amazonmwsauth} from '../../../auth/amazonmwsauth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsReportConfig} from './_baseReports';
import {AmazonMwsEstimatedFeeReportConfig} from './_baseLifeTimeReports';

export async function getMarketplaceReport(
  account: AmazonMwsAccount,
  config: AmazonMwsEstimatedFeeReportConfig,
  reportType: string
) {
  if (config.marketplace_id) {
    const client = Amazonmwsauth.getClient(account);
    return await client.listingsMarketplaceReport(config.marketplace_id, reportType);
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
  const client = Amazonmwsauth.getClient(account);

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
  const client = Amazonmwsauth.getClient(account);

  return client.downloadReport(reportStatus);
}

export function fixDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return today;
}

export function baseBuildData(res: DataResponse) {
  // Make sure there are no shifted, bad reports resulted
  res.forEach((datum: any) => {
    const isShiftedPrice = datum.price && isNaN(datum.price);
    const isShiftedBusinessPrice = datum['Business Price'] in datum && isNaN(datum['Business Price']);
    if (isShiftedPrice || isShiftedBusinessPrice) {
      throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
    }
  });
}
