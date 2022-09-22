import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {toShortISO} from '@pma/shared/utils/date/date';
import {pinterestAdsAnalyticsCurrencyFields, pinterestAdsAnalyticsFields} from '../constants';
import {PinterestAPIClient} from '../../../api/pinterest.api';

export interface PinterestAdsDeliveryMetricsReportConfig extends ReportDataConfig {
  advertiser_id: string;
  attributions: string;
  conversion_report_time: string;
}

export abstract class PinterestAdsDeliveryMetricsReport extends ConnectorReport<
  PinterestAccount,
  PinterestAdsDeliveryMetricsReportConfig
> {
  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  dateColumns = ['DATE'];

  dimensions: string[] = [];
  abstract analyticsLevel: string;

  // TODO asyncreport behaviour

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDeliveryMetricsReportConfig) {
    const client = new PinterestAPIClient(account);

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
      click_window_days: `DAYS_${click}`,
      engagement_window_days: `DAYS_${engage}`,
      view_window_days: `DAYS_${view}`,
      conversion_report_time: config.conversion_report_time ?? 'TIME_OF_AD_ACTION',
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      columns: fields,
    };

    return client.asyncDeliveryMetrics(config.advertiser_id, body);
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
