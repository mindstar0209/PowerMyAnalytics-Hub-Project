import {TaboolaBaseSummaryReport, TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TaboolaAccount} from '../../../taboola.account';
import {reportQueries} from './util';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class TaboolaSummaryCountriesReport extends TaboolaBaseSummaryReport {
  type = 'summary_countries';
  taboolaType = 'country_breakdown';

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    const data = await super.report(account, dateRange, config);

    return this.buildData(data);
  }

  reportQueries(account: TaboolaAccount): Dictionary[] {
    return reportQueries(account);
  }
}
