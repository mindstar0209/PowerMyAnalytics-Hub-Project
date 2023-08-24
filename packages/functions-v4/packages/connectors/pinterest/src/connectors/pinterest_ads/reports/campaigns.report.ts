import {PinterestAdsDimensionsReport, PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {PinterestAccount} from '../../../pinterest.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class PinterestAdsCampaignsReport extends PinterestAdsDimensionsReport {
  type = 'campaigns';

  idKey = 'campaign_id';
  dateFields = ['created_time', 'start_time', 'end_time', 'updated_time'];
  currencyFields = ['daily_spend_cap', 'lifetime_spend_cap'];
  deleteFields = ['tracking_urls'];

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDimensionsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return report.map(datum => {
      // preserve legacy key names (v5 -> v4)
      datum.campaign.campaign_budget_optimization_enabled = datum.campaign.is_campaign_budget_optimization;
      delete datum.campaign.is_campaign_budget_optimization;

      datum.campaign.flexible_daily_budgets_enabled = datum.campaign.is_flexible_daily_budgets;
      delete datum.campaign.is_flexible_daily_budgets;
      return datum;
    });
  }
}
