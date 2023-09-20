import {TaboolaAccount} from '../../../taboola.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaBaseSummaryBreakdownReport} from './_base.taboola.summary.breakdown.report';
import {TaboolaBaseReportDataConfig} from '../constants';

export class TaboolaSummaryAudienceReport extends TaboolaBaseSummaryBreakdownReport {
  type = 'summary_audience';
  taboolaType = 'user_segment_breakdown';

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    return await super.report(account, dateRange, config);
  }
}
