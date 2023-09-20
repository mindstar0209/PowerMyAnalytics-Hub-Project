import {TaboolaAccount} from '../../../taboola.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaBaseSummaryBreakdownReport} from './_base.taboola.summary.breakdown.report';
import {TaboolaBaseReportDataConfig} from '../constants';

export class TaboolaSummaryPlatformsReport extends TaboolaBaseSummaryBreakdownReport {
  type = 'summary_platforms';
  taboolaType = 'platform_breakdown';

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    const data = await super.report(account, dateRange, config);

    return data.map(datum => this.buildDatum(datum));
  }
}
