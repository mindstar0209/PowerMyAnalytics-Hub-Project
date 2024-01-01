import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseInsightsReport, AppleSearchAdsReportDataConfig} from './base_insights.report';

export class AppleSearchAdsAdGroupsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'adgroups';

  async report(account: AppleSearchAdsAccount, dateRange: DateRange, config: AppleSearchAdsReportDataConfig) {
    return await super.report(account, dateRange, config);
  }
}
