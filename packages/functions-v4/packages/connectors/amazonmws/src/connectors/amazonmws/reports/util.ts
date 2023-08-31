import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSReportConfig} from './_baseReports';
import {amazonMWSMarketplaces} from '../constants';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export async function getMarketplaceReport(account: AmazonMWSAccount, type: string, marketplaceId: string) {
  const client = AmazonMWSAuth.getClient(account);

  return client.spByMarketplaceReport(type, marketplaceId);
}

export interface AmazonMWSByMarketplaceReportConfig extends ReportDataConfig {
  marketplace_id: string;
}

export async function asyncReportStatusUtil(
  account: AmazonMWSAccount,
  dateRange: DateRange,
  config: AmazonMWSReportConfig,
  reportInfo: any
) {
  const client = AmazonMWSAuth.getClient(account);
  let req: DataResponse;
  try {
    req = await client.getReportStatus(reportInfo);
  } catch (error) {
    console.error(error);
    if (
      error.code === 'RequestThrottled' ||
      error.message.includes('RequestThrottled') ||
      error.message.includes('Request is throttled') ||
      error.message.includes('You exceeded your quota')
    ) {
      return false;
    }
    throw error;
  }
  const reportStatus = req.data;
  if (reportStatus.processingStatus === 'DONE' || reportStatus.processingStatus === 'CANCELLED') {
    // CANCELLED is equal to "done no data"
    return reportStatus;
  }
  if (reportStatus.processingStatus === 'FATAL') {
    throw new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'); // #1949
  }

  return false;
}

export async function asyncReportDataUtil(
  account: AmazonMWSAccount,
  dateRange: DateRange,
  config: AmazonMWSReportConfig,
  reportInfo: string,
  reportStatus: any
): Promise<any> {
  if (reportStatus.processingStatus === 'CANCELLED') {
    console.info('Report has no data');
    return new DataResponse([]);
  }
  const client = AmazonMWSAuth.getClient(account);

  return client.downloadReport(reportStatus);
}

export function currentDateTime() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return today;
}

export function verifyReportStructure(res: DataResponse, fields: string[] = ['Business Price']) {
  // Make sure there are no shifted, bad reports resulted
  res.forEach((datum: any) => {
    const isShifted = fields.some(field => datum[field] && isNaN(datum[field]));
    if (isShifted) {
      throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
    }
  });
}

export function barrieIsFBA(account: AmazonMWSAccount) {
  return account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
}

export function queriesByMarketplace(account: AmazonMWSAccount, type: string) {
  const isFBA = barrieIsFBA(account);
  if (!isFBA) {
    return [];
  }

  const marketplaces = account.marketplaces || [];

  const isSupported = (m: string, t: string) => {
    const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
    return !s || !s.has(t);
  };

  return marketplaces
    .filter(m => isSupported(m, type))
    .map(c => ({
      ['account_id']: account.id,
      marketplace_id: c,
    })); // single marketplace per request
}
