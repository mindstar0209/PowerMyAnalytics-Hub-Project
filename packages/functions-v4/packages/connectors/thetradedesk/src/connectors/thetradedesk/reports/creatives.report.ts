import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskBaseReportConfig} from './_baseReport';

export class TheTradeDeskCreativesReport extends TheTradeDeskBaseReport {
  type = 'creatives';
  path = 'creative/query/advertiser';

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskBaseReportConfig) {
    return await super.report(account, dateRange, config);
  }
}
