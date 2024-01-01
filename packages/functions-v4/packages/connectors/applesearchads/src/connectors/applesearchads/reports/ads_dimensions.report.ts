import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseDimensionsReport, AppleSearchAdsReportDataConfig} from './base_dimensions.report';

export class AppleSearchAdsAdsDimensionsReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'ads_dimensions';
  path = 'ads/find';

  async report(account: AppleSearchAdsAccount, dateRange: DateRange, config: AppleSearchAdsReportDataConfig) {
    return await super.report(account, dateRange, config);
  }
}
