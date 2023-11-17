import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonAdsAccount} from '../../../amazon.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {
  amazonAdsMetrics,
  amazonAdsReportAdditionalMetrics,
  AmazonBody,
  amazonFieldsLegacyToAPI,
  AmazonV2Body,
  AmazonV3Body,
  AmazonV3Configuration,
  campaignBiddingStrategy,
} from '../constants';
import {AmazonAuth} from '../../../auth/amazon.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';
import {DateTime} from 'luxon';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';

export function formatDateFields(date: string, fromFormat: string, toFormat: string) {
  return DateTime.fromFormat(date, fromFormat).toFormat(toFormat);
}

export function buildV3Body(
  columns: string[],
  reportTypeId: string,
  groupBy: string[],
  date: DateRange,
  filters?: any[]
) {
  const configuration: AmazonV3Configuration = {
    adProduct: 'SPONSORED_PRODUCTS',
    columns,
    reportTypeId,
    format: 'GZIP_JSON',
    groupBy,
    timeUnit: 'DAILY',
  };
  if (filters) {
    configuration.filters = filters;
  }

  return {
    configuration,
    startDate: toShortISO(date.start),
    endDate: toShortISO(date.end),
  } as AmazonV3Body;
}

export function buildV2Body(body: any, columns: string[], date: Date) {
  let endDate = toShortISO(date);
  endDate = formatDateFields(endDate, 'yyyy-MM-dd', 'yyyyMMdd');
  return {
    reportDate: endDate, // only one day YYYYMMDD
    metrics: columns.join(','),
    ...body,
  } as AmazonV2Body;
}

const dateRangeSensitiveByCampaignType: Dictionary<number> = {sp: 30, sb: 1, sd: 1};

export abstract class AmazonBasePerformanceReport extends ConnectorReport<AmazonAdsAccount, AmazonAdsReportDataConfig> {
  isLive = false;
  dateRangeSensitiveSecondaryKey = 'campaignType';
  maxReportDays = dateRangeSensitiveByCampaignType;
  dataAvailabilityDescription = 'For api v2 date is 60 days and for api v3 date is 95 days';

  fieldsMapper = new FieldsMapper(amazonFieldsLegacyToAPI);

  abstract buildBody(
    config: AmazonAdsReportDataConfig,
    dateRange: DateRange,
    metrics: string[],
    profileType?: string
  ): AmazonBody;

  abstract recordType: string;

  async asyncReportStatus(
    account: AmazonAdsAccount,
    dateRange: DateRange,
    config: AmazonAdsReportDataConfig,
    reportInfo: string
  ): Promise<any> {
    const client = AmazonAuth.getClient(account);
    let reportStatus;
    try {
      reportStatus = await client.getReportStatus(reportInfo, config);
    } catch (e) {
      if (e instanceof TryAgainSoonError) {
        return false;
      }
      if (e.message.includes('Unauthorized')) {
        // weird error from amazon during report status check, ignore and check status again
        return false;
      }
      throw e;
    }

    console.log('reportStatus', reportStatus);
    const status = reportStatus.status;
    // https://advertising.amazon.com/API/docs/en-us/offline-report-prod-3p#/Asynchronous%20Reports/getAsyncReport
    if (status === 'SUCCESS' || status === 'COMPLETED') {
      return reportStatus;
    }
    if (status === 'IN_PROGRESS' || status === 'PROCESSING' || status === 'PENDING') {
      return false;
    }
    if (status === 'FAILURE' || status === 'FAILED') {
      throw new Error('report status - FAILURE');
    }

    throw new httpErrors.InternalServerError(`Explore report status - ${reportStatus.report_status}`);
  }

  async asyncReportData(
    account: AmazonAdsAccount,
    dateRange: DateRange,
    config: AmazonAdsReportDataConfig,
    reportInfo: string,
    reportStatus: any
  ) {
    const client = AmazonAuth.getClient(account);

    const report = await client.downloadReport(reportStatus, config);

    if (reportStatus.location) {
      // v2
      // report is only for one day
      const end = toShortISO(dateRange.end);
      report.forEach(datum => {
        datum.date = end;
      });
    }

    if (config.campaignType === 'sp' && report[0].campaignBiddingStrategy) {
      report.forEach(datum => {
        datum.campaignStrategy = datum.campaignBiddingStrategy;
        delete datum.campaignBiddingStrategy;

        datum.campaignStrategy = campaignBiddingStrategy[datum.campaignStrategy];
        if (datum.costPerClick > 0) {
          datum.costType = 'CPC';
        }
      });
    }

    return new DataResponse(report);
  }
  async report(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    const client = AmazonAuth.getClient(account);
    let daysLimit = 60; // v2
    if (config.campaignType === 'sp') {
      // v3
      daysLimit = 95;
    }

    const earliest = new Date(new Date().getTime() - daysLimit * dayTime);
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }

    const profile = (account.profiles || []).find(a => a.id === config.profile_id);
    if (!profile) {
      throw new httpErrors.BadRequest('Account not found');
    }

    const additionalMetrics = amazonAdsReportAdditionalMetrics[config.type] || [];
    const metrics = (amazonAdsMetrics[config.campaignType] as string[]).concat(additionalMetrics);
    const body = this.buildBody(config, dateRange, metrics, profile.type);

    return await client.generatePerformanceReports(body, config.campaignType, this.recordType, config.profile_id);
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    return [];
  }
}
