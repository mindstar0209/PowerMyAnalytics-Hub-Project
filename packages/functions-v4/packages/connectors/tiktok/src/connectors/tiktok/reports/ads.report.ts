import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBaseDimensionsReport} from './_baseDimensionReport';
import {
  arrayToString,
  tiktokAdsMetrics,
  tiktokDimensions,
  tiktokLevels,
  TikTokParams,
  TikTokReportDataConfig,
} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsReport extends TikTokBaseDimensionsReport {
  type = 'ads';

  dataAvailabilityDescription = ''; // TODO remove if default

  maxReportDays = 30;

  joins = {
    ads_dimensions: {isUnique: true, keys: ['ad_id']},
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: TikTokReportDataConfig, dateRange: DateRange): TikTokParams {
    const params = super.defaultBuildParams(config, dateRange);
    params.report_type = 'BASIC';
    params.dimensions = [];
    let granularity: string | null = 'stat_time_day';
    params.data_level = 'AUCTION_AD';
    params.metrics = arrayToString(tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']));
    params.dimensions.push('ad_id');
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

  buildData(data: DataResponse<any>, start: string): DataResponse<any> {
    return super.defaultBuildData(data, start);
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
