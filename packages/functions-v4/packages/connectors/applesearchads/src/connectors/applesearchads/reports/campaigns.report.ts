import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseInsightsReport, AppleSearchAdsReportDataConfig} from './base_insights.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class AppleSearchAdsCampaignsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'campaigns';

  async report(account: AppleSearchAdsAccount, dateRange: DateRange, config: AppleSearchAdsReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
