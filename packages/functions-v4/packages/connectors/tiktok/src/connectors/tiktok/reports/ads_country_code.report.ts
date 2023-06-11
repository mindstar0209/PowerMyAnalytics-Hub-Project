import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {tiktokAudienceMetrics, tiktokDimensions} from '../constants';
import {TikTokAdsInsightsReportConfig, TikTokBaseInsightsReports} from './_baseInsightsReports';

export class TikTokAdsCountryCodeReport extends TikTokBaseInsightsReports {
  type = 'ads_country_code';

  report_type = 'AUDIENCE';
  data_level = 'AUCTION_ADVERTISER';
  dimensions = ['advertiser_id', 'stat_time_day'].concat(tiktokDimensions[this.type]);
  metrics = tiktokAudienceMetrics;

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsInsightsReportConfig) {
    return await super.report(account, dateRange, config);
  }
}
