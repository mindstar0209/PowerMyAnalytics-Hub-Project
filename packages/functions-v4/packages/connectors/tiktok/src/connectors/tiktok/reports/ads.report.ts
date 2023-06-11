import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAdsInsightsReportConfig, TikTokBaseInsightsReports} from './_baseInsightsReports';
import {tiktokAdsMetrics, tiktokDimensions, tiktokLevels, TikTokInsightsParams} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {toShortISO} from '@pma/shared/utils/date/date';
import {arrayToString} from '../../../api/tiktok.api';

export class TikTokAdsReport extends TikTokBaseInsightsReports {
  type = 'ads';

  report_type = 'BASIC';
  data_level = 'AUCTION_AD';
  dimensions = ['ad_id'];
  metrics = tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);

  joins = {
    ads_dimensions: {isUnique: true, keys: ['ad_id']},
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsInsightsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: TikTokAdsInsightsReportConfig, dateRange: DateRange): TikTokInsightsParams {
    let granularity: string | null = 'stat_time_day';

    if (config.fields && config.fields.includes('reach')) {
      granularity = config.fields.includes('date') ? 'stat_time_day' : null;
      const possibleLevels = subsetFields(tiktokDimensions['ads'], config.fields);
      const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
      this.data_level = tiktokLevels[levelDimension];
      this.dimensions = [levelDimension];

      const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
      const metricsFields = subsetFields(tiktokAdsMetrics, config.fields);
      this.metrics = metricsDimensions.concat(metricsFields);
    }

    if (granularity) {
      this.dimensions.push(granularity);
    }

    return {
      advertiser_id: config.account_id,
      report_type: this.report_type,
      data_level: this.data_level,
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      metrics: arrayToString(this.metrics),
      dimensions: arrayToString(this.dimensions),
      page_size: 1000,
      ...config.page,
    };
  }
}
