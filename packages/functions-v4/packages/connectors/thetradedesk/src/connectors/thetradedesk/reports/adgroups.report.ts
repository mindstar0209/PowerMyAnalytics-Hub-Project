import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskBaseReportConfig} from './_baseReport';

export class TheTradeDeskAdGroupsReport extends TheTradeDeskBaseReport {
  type = 'adgroups';
  path = 'adgroup/query/advertiser';

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskBaseReportConfig) {
    return await super.report(account, dateRange, config);
  }
}
