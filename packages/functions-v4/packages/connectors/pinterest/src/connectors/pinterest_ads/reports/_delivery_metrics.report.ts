import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';

export type PinterestAdsDeliveryMetricsReportConfig = ReportDataConfig;

export abstract class PinterestAdsDeliveryMetricsReport extends ConnectorReport<
  PinterestAccount,
  PinterestAdsDeliveryMetricsReportConfig
> {
  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDeliveryMetricsReportConfig) {
    // TODO
    /*
                const fields = (0, subset_fields_1.subsetFields)(pinterest_config_1.pinterestAdsAnalyticsDimensions[config.type].concat(pinterest_config_1.pinterestAdsAnalyticsFields).concat(pinterest_config_1.pinterestAdsAnalyticsCurrencyFields), config.fields);
                let granularity = 'DAY';
                if (config.fields) {
                    granularity = !(config.fields.includes(this.dateColumn)) ? 'TOTAL' : 'DAY';
                }
                // extract windows
                const [click, engage, view] = config.attributions ? config.attributions.split('/') : ['30', '30', '30'];
                const body = {
                    granularity,
                    level: pinterest_config_1.pinterestAdsAnalyticsLevel[config.type],
                    click_window_days: `DAYS_${click}`,
                    engagement_window_days: `DAYS_${engage}`,
                    view_window_days: `DAYS_${view}`,
                    conversion_report_time: config.conversion_report_time ? config.conversion_report_time : 'TIME_OF_AD_ACTION',
                    start_date: (0, date_1.toShortISO)(dateRange.start),
                    end_date: (0, date_1.toShortISO)(dateRange.end),
                    columns: fields
                };
                const asyncReq = await this.provider.asyncRequest(`ads/v4/advertisers/${config.advertiser_id}/delivery_metrics/async`, account.token, body);
                return new data_response_1.AsyncDataResponse(asyncReq);
        }
    */
    return new DataResponse([], []).tz(account.timezone);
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
