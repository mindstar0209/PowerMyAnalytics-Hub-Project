import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MicrosoftAccount} from '../../../microsoft.account';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';
import {dayTime} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {performanceStatisticsFields, removeWhenUsePerformanceStatisticsFields, urlVariables} from '../constants';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {ReportRequestStatus} from '../../../api/types/reportingservice';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import url from 'url';

export interface BingPerformanceReportConfig extends ReportDataConfig {
  account: string;
}

export abstract class BingPerformanceReport extends ConnectorReport<MicrosoftAccount, BingPerformanceReportConfig> {
  dataAvailabilityDescription =
    'Data is available for up to 36 months back (https://learn.microsoft.com/en-us/advertising/guides/report-data-retention-time-periods?view=bingads-13)';
  dataAvailabilityDays = {start: 0, end: 365 * 3};
  dateColumns = ['TimePeriod'];

  abstract readonly reportType: string;

  // Minimal dimension to drill down, and a measurement column (at least one is required)
  abstract readonly requiredFields: string[];
  abstract readonly supportedFields: string[];

  readonly hasPerformanceStatistics: boolean = false;

  buildRequestFields(fields?: string[]) {
    let requestFields = subsetFields(this.supportedFields, fields, this.requiredFields);

    // Add performance statistics fields if needed
    if (fields && this.hasPerformanceStatistics) {
      const performanceStatisticsRequestFields = subsetFields(performanceStatisticsFields, fields);
      const clashingPerformanceStatisticsFields = subsetFields(removeWhenUsePerformanceStatisticsFields, fields);
      if (performanceStatisticsRequestFields.length > 0 && clashingPerformanceStatisticsFields.length > 0) {
        throw new httpErrors.BadRequest(
          'Can\'t report impression share fields together with TopVsOther, BidMatchType or DeviceOS field',
        );
      }
      requestFields = requestFields.concat(performanceStatisticsRequestFields);
    }

    // Add Final URL if supported by the endpoint
    if (
      requestFields.includes('DestinationUrl') &&
      !requestFields.includes('FinalUrl') &&
      this.supportedFields.includes('FinalUrl')
    ) {
      requestFields.push('FinalUrl');
    }

    return requestFields;
  }

  async report(account: MicrosoftAccount, dateRange: DateRange, config: BingPerformanceReportConfig) {
    // TODO: handle generally
    // can fetch 36 months back
    // https://docs.microsoft.com/en-us/advertising/guides/report-data-retention-time-periods?view=bingads-13
    const earliest = new Date(new Date().getTime() - 365 * 3 * dayTime);
    if (dateRange.start < earliest) {
      earliest.setHours(0, 0, 0, 0); // report use datetime, set it to the start of the date
      dateRange.start = earliest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }

    const client = MicrosoftAuth.getClient(account);
    const fields = this.buildRequestFields(config.fields);

    return client.generateReport(config.account, this.reportType, dateRange.start, dateRange.end, fields);
  }

  async asyncReportStatus(
    account: MicrosoftAccount,
    dateRange: DateRange,
    config: BingPerformanceReportConfig,
    reportInfo: string,
  ) {
    const client = MicrosoftAuth.getClient(account);
    const info = await client.getReportInfo(reportInfo);

    switch (info?.Status) {
      case 'Success':
        return info; // Includes the download URL
      case 'Error':
        throw new TryAgainSoonResetAuxiliaryError('Report failed');
      default:
        return false;
    }
  }

  attachUtmParameters(datum: Dictionary): Dictionary {
    let dUrl: string = datum.DestinationUrl ?? datum.FinalUrl;
    if (dUrl) {
      if (!dUrl.startsWith('http')) {
        dUrl = 'http://' + dUrl;
      }

      // Replace URL variables parameters
      for (const [k, v] of Object.entries(urlVariables)) {
        const kName = `{${k}}`;
        if (v in datum && dUrl.indexOf(kName) > -1) {
          dUrl = dUrl.replace(kName, encodeURIComponent(datum[v]));
        }
      }

      const params = new url.URLSearchParams(url.parse(dUrl).query as string);
      datum.DestinationUrl_utm_source = params.get('utm_source');
      datum.DestinationUrl_utm_medium = params.get('utm_medium');
      datum.DestinationUrl_utm_campaign = params.get('utm_campaign');
      datum.DestinationUrl_utm_content = params.get('utm_content');
      datum.DestinationUrl_utm_term = params.get('utm_term');
    }

    return datum;
  }

  buildDatum(datum: any) {
    this.attachUtmParameters(datum);

    // We want to use AveragePosition as a formula
    if (datum.AveragePosition) {
      datum.FullPosition = Math.round(datum.AveragePosition * datum.Impressions);
    }

    if (datum.FinalUrl && datum.FinalUrlSuffix) {
      datum.FinalUrl += '?' + datum.FinalUrlSuffix;
    }

    // Convert performance metrics from percentages to decimals
    if (this.hasPerformanceStatistics) {
      for (const f of performanceStatisticsFields) {
        if (datum[f]) {
          datum[f] = Number(datum[f].replace(/%/g, '')) / 100;
        }
      }
    }

    return datum;
  }

  async asyncReportData(
    account: MicrosoftAccount,
    dateRange: DateRange,
    config: BingPerformanceReportConfig,
    reportInfo: string,
    reportStatus: ReportRequestStatus,
  ) {
    if (!reportStatus.ReportDownloadUrl) {
      return new DataResponse([]);
    }

    const client = MicrosoftAuth.getClient(account);
    const data = await client.downloadReport(reportStatus.ReportDownloadUrl);

    return data.map(this.buildDatum.bind(this));
  }

  queries(account: MicrosoftAccount) {
    const accounts = account.activeAccounts ?? [];
    return accounts.map(a => ({account: a.Id}));
  }
}
