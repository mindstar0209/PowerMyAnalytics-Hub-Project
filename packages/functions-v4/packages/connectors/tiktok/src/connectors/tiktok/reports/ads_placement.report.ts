import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {tiktokAudienceMetrics, tiktokDimensions} from '../constants';
import {TikTokAdsInsightsReportConfig, TikTokBaseInsightsReports} from './_baseInsightsReports';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsPlacementReport extends TikTokBaseInsightsReports {
  type = 'ads_placement';

  report_type = 'AUDIENCE';
  data_level = 'AUCTION_ADVERTISER';
  dimensions = ['advertiser_id', 'stat_time_day'].concat(tiktokDimensions[this.type]);
  metrics = tiktokAudienceMetrics;

  renameMetric(data: DataResponse) {
    data.forEach((datum: any) => {
      datum.placement_id = datum.placement; // Preserve the original field name
      delete datum.placement;
    });
  }

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsInsightsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse, start: string): any {
    super.buildData(data, start);
    this.renameMetric(data);
    super.buildAudienceDimensions(data, this.dimensions);
  }
}
