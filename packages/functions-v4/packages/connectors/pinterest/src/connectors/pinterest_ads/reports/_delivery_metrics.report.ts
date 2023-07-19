import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {toShortISO} from '@pma/shared/utils/date/date';
import {pinterestAdsAnalyticsCurrencyFields, pinterestAdsAnalyticsFields} from '../constants';
import {PinterestAsyncReportInfo} from '../../../api/pinterest.api';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import fetch from 'node-fetch';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {PinterestAuth} from '../../../auth/pinterest.auth';

export interface PinterestAdsDeliveryMetricsReportConfig extends ReportDataConfig {
  advertiser_id: string;
  attributions: string;
  conversion_report_time: string;
}

export abstract class PinterestAdsDeliveryMetricsReport extends ConnectorReport<
  PinterestAccount,
  PinterestAdsDeliveryMetricsReportConfig
> {
  maxReportDays = 185;

  dateColumns = ['DATE'];

  dimensions: string[] = [];
  abstract analyticsLevel: string;

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDeliveryMetricsReportConfig) {
    const client = PinterestAuth.getClient(account);

    const allFields = this.dimensions.concat(pinterestAdsAnalyticsFields).concat(pinterestAdsAnalyticsCurrencyFields);
    const fields = subsetFields(allFields, config.fields);

    let granularity = 'DAY';
    if (config.fields && !this.dateColumns.some(c => config.fields?.includes(c))) {
      granularity = 'TOTAL';
    }

    // extract windows
    const [click, engage, view] = config.attributions ? config.attributions.split('/') : ['30', '30', '30'];
    const body = {
      granularity,
      level: this.analyticsLevel,
      click_window_days: Number(click),
      engagement_window_days: Number(engage),
      view_window_days: Number(view),
      conversion_report_time: config.conversion_report_time ? config.conversion_report_time : 'TIME_OF_AD_ACTION',
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      columns: fields,
    };

    return client.asyncDeliveryMetrics(config.advertiser_id, body);
  }

  async asyncReportStatus(
    account: PinterestAccount,
    dateRange: DateRange,
    config: PinterestAdsDeliveryMetricsReportConfig,
    reportInfo: any
  ): Promise<any> {
    const client = PinterestAuth.getClient(account);

    let req: DataResponse;
    try {
      req = await client.asyncRequestStatus(config.advertiser_id, reportInfo);
    } catch (error) {
      if (error instanceof httpErrors.TooManyRequests) {
        return false;
      }
      throw error;
    }

    const reportStatus = req.data as {report_status: string; url: string};
    console.log('reportStatus', reportStatus);

    switch (reportStatus.report_status) {
      case 'FINISHED':
        return reportStatus;
      case 'IN_PROGRESS':
        return false;
      case 'FAILED':
        throw new TryAgainSoonResetAuxiliaryError('report status - FAILED');
      case 'DOES_NOT_EXIST':
      case 'EXPIRED':
      case 'CANCELLED':
        throw new Error(`report status - ${reportStatus.report_status}`);
    }

    throw new Error(`Explore report status - ${reportStatus.report_status}`);
  }

  async downloadReport(url: string): Promise<any[][]> {
    const res = await fetch(url);
    const text = await res.text();
    // The response is a JSON file containing long IDs. {"_ID": 12345678910111213141}.
    // Using JSON.parse, these numbers overflow, so we use strings instead {"_ID": "12345678910111213141"}
    const fixedText = text.replace(/_ID": ?(\d+)/g, '_ID":"$1"');
    return Object.values(JSON.parse(fixedText));
  }

  async asyncReportData(
    account: PinterestAccount,
    dateRange: DateRange,
    config: PinterestAdsDeliveryMetricsReportConfig,
    reportInfo: any,
    reportStatus: PinterestAsyncReportInfo
  ): Promise<DataResponse> {
    const data = await this.downloadReport(reportStatus.url);
    console.info('done downloading', data);

    let report = [{DATE: toShortISO(dateRange.start)}, {DATE: toShortISO(dateRange.end)}]; // padding, because of live requests limit of 186 days
    if (data.length === 0) {
      return new DataResponse(report);
    }

    const currencyFields = subsetFields(pinterestAdsAnalyticsCurrencyFields, config.fields);
    report = report.concat(this.buildData(flatArrayList(data), currencyFields));

    return new DataResponse(report);
  }

  private buildData(data: any[], currencyFields: string[]): any[] {
    return data.map(datum => {
      // fix micro currency
      currencyFields.forEach(f => {
        if (datum[f]) {
          datum[f] = datum[f] / 1000000;
        }
      });

      // must delete because it's a duplicate column for the cmk advertiser_id (not case sensitive)
      delete datum.ADVERTISER_ID;

      return datum;
    });
  }

  queries(account: PinterestAccount) {
    const advertisers = account.advertisers ?? [];
    return advertisers.map(a => ({
      advertiser_id: a.id,
      attributions: '',
      conversion_report_time: '',
    }));
  }
}
