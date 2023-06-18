import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokReportDataConfig, TikTokBaseInsightsReports, TikTokInsightsParams} from './_baseInsightsReports';
import {tiktokAdsMetrics, tiktokDimensions, tiktokLevels} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {arrayToString} from '../../../api/tiktok.api';

export class TikTokAdsReport extends TikTokBaseInsightsReports {
  type = 'ads';

  report_type = 'BASIC';
  data_level = 'AUCTION_AD';
  dimensions = ['ad_id', 'stat_time_day'];
  metrics = tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);

  joins = {
    ads_dimensions: {isUnique: true, keys: ['ad_id']},
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: TikTokReportDataConfig, dateRange: DateRange): TikTokInsightsParams {
    const params = super.buildParams(config, dateRange);

    if (config.fields && config.fields.includes('reach')) {
      const granularity = config.fields.includes('date') ? 'stat_time_day' : null;
      const possibleLevels = subsetFields(tiktokDimensions['ads'], config.fields);
      const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
      params.data_level = tiktokLevels[levelDimension];
      params.dimensions = [levelDimension];

      const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
      const metricsFields = subsetFields(tiktokAdsMetrics, config.fields);
      params.metrics = arrayToString(metricsDimensions.concat(metricsFields));

      if (granularity) {
        params.dimensions.push(granularity);
      }
      params.dimensions = arrayToString(params.dimensions);
    }

    return params;
  }
}
