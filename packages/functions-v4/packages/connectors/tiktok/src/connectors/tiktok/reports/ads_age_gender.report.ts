import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAdsInsightsReportConfig, TikTokBaseInsightsReports} from './_baseInsightsReports';
import {tiktokAudienceMetrics, tiktokDimensions} from '../constants';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsAgeGenderReport extends TikTokBaseInsightsReports {
  type = 'ads_age_gender';

  report_type = 'AUDIENCE';
  data_level = 'AUCTION_ADVERTISER';
  dimensions = ['advertiser_id', 'stat_time_day'].concat(tiktokDimensions[this.type]);
  metrics = tiktokAudienceMetrics;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsInsightsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse, start: string): any {
    super.buildData(data, start);
    super.buildAudienceDimensions(data, this.dimensions);
  }
}
