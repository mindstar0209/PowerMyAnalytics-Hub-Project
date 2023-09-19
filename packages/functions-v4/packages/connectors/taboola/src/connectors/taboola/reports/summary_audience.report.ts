import {TaboolaBaseSummaryReport, TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {reportQueries} from './util';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TaboolaSummaryAudienceReport extends TaboolaBaseSummaryReport {
  type = 'summary_audience';
  taboolaType = 'user_segment_breakdown';

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    const data = await super.report(account, dateRange, config);

    return this.buildData(data);
  }

  buildData(res: DataResponse) {
    return res;
  }

  reportQueries(account: TaboolaAccount): Dictionary[] {
    return reportQueries(account);
  }
}
