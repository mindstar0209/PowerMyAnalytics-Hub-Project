import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {
  arrayToString,
  tiktokAdsMetrics,
  tiktokAudience,
  tiktokAudienceMetrics,
  tiktokDimensions,
  tiktokLevels,
  TikTokParams,
  TikTokReportDataConfig,
} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {toShortISO} from '@pma/shared/utils/date/date';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';

function buildData(data: DataResponse, type: string, start: string): DataResponse {
  return data.map((datum: any) => {
    datum.dimensions.date = datum.dimensions.stat_time_day || start;
    delete datum.dimensions.stat_time_day;

    if (type === 'ads_placement') {
      datum.dimensions.placement_id = datum.dimensions.placement; // Preserve the original field name
      delete datum.placement;
    }

    datum.metrics.real_time_result = datum.metrics.real_time_result === '-' ? null : datum.metrics.real_time_result;

    const allFields = {...datum.metrics, ...datum.dimensions};
    const array = ['gender', 'age', 'country_code', 'platform', 'placement'];

    array.forEach(f => (allFields[f] === 'None' ? (allFields[f] = null) : allFields[f]));

    return allFields;
  });
}

export abstract class TikTokBaseDimensionsReport extends DateInvariantConnectorReport<TikTokAccount> {
  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const client = TikTokAuth.getClient(account);
    let reportType = 'AUDIENCE';
    let level = 'AUCTION_ADVERTISER';
    let dimensions: string[] = [];
    let granularity: string | null = 'stat_time_day';
    let metrics: string[];
    if (config.type === 'ads') {
      reportType = 'BASIC';
      level = 'AUCTION_AD';
      metrics = tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);
      dimensions.push('ad_id');
      if (config.fields && config.fields.includes('reach')) {
        granularity = config.fields.includes('date') ? 'stat_time_day' : null;
        const possibleLevels = subsetFields(tiktokDimensions['ads'], config.fields);
        const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
        level = tiktokLevels[levelDimension];
        dimensions = [levelDimension];
        const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
        const metricsFields = subsetFields(tiktokAdsMetrics, config.fields);
        metrics = metricsDimensions.concat(metricsFields);
      }
    } else {
      // Audience breakdowns
      metrics = tiktokAudienceMetrics;
      dimensions.push('advertiser_id');
      dimensions = dimensions.concat(tiktokDimensions[config.type]);
    }

    if (granularity) {
      dimensions.push(granularity);
    }

    const params: TikTokParams = {
      advertiser_id: config.account_id,
      report_type: reportType,
      data_level: level,
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      metrics: arrayToString(metrics),
      dimensions: arrayToString(dimensions),
      page_size: 1000,
      ...config.page,
    };

    let res = await client.integrated(params);

    buildData(res, this.type, toShortISO(dateRange.start));

    if (reportType === 'AUDIENCE') {
      Object.keys(tiktokAudience).forEach(d => {
        if (dimensions.includes(d.split('_')[0])) {
          // placement is actually placement_id
          res.forEach(datum => {
            datum[d] = tiktokAudience[d][datum[d]] || readableName(datum[d]);
          });
        }
      });
    }
    // generate null rows for dates that not in the report
    if (!config.page) {
      // padding only on first page with start and end date
      res = res.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
    }

    return res;
  }
}
