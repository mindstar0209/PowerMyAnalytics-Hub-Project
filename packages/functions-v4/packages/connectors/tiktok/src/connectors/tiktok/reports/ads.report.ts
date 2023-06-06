import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBaseInsightsReports} from './_baseInsightsReports';
import {
  arrayToString,
  tiktokAdsMetrics,
  tiktokDimensions,
  tiktokLevels,
  insightsReportsParams,
  TikTokReportDataConfig,
} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class TikTokAdsReport extends TikTokBaseInsightsReports {
  type = 'ads';

  joins = {
    ads_dimensions: {isUnique: true, keys: ['ad_id']},
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: TikTokReportDataConfig, dateRange: DateRange): insightsReportsParams {
    const params = super.defaultBuildParams(config, dateRange);
    let granularity: string | null = 'stat_time_day';
    params.report_type = 'BASIC';
    params.dimensions = ['ad_id'];
    params.data_level = 'AUCTION_AD';
    params.metrics = arrayToString(tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']));

    if (config.fields && config.fields.includes('reach')) {
      granularity = config.fields.includes('date') ? 'stat_time_day' : null;
      const possibleLevels = subsetFields(tiktokDimensions['ads'], config.fields);
      const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
      params.data_level = tiktokLevels[levelDimension];
      params.dimensions = [levelDimension];

      const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
      const metricsFields = subsetFields(tiktokAdsMetrics, config.fields);
      params.metrics = arrayToString(metricsDimensions.concat(metricsFields));
    }

    if (granularity) {
      params.dimensions.push(granularity);
    }

    params.dimensions = arrayToString(params.dimensions);
    return params;
  }

  buildData(data: DataResponse, start: string) {
    super.defaultBuildData(data, start);
  }

  queries(account: TikTokAccount): {account_id: string}[] {
    return [];
  }

  reportQueries(account: TikTokAccount): Dictionary[] {
    return super.queries(account);
  }
}
