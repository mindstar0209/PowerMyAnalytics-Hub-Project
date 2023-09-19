import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaAccount} from '../../../taboola.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {validateADAccountExist} from './util';

export interface TaboolaBaseReportDataConfig extends ReportDataConfig {
  account_id: string;
}

export abstract class TaboolaBaseSummaryReport extends ConnectorReport<TaboolaAccount, TaboolaBaseReportDataConfig> {
  abstract taboolaType: string;

  isDateRangeExclusive = true;
  maxReportDays = 30;

  buildData(res: DataResponse) {
    return res.map(datum => {
      datum.conversions_from_clicks = datum.cpa_actions_num_from_clicks;
      delete datum.cpa_actions_num_from_clicks;
      datum.conversions_from_views = datum.cpa_actions_num_from_views;
      delete datum.cpa_actions_num_from_views;

      return datum;
    });
  }

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account.accounts ?? {}, config.account_id);

    const client = TaboolaAuth.getClient(account);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {start_date: start, end_date: end};

    // account level data - non daily
    const res = await client.summaryByBreakdowns(config.account_id, this.taboolaType, otherParams);

    return res.map(datum => {
      datum.date = start;
      datum.conversions = datum.cpa_actions_num;
      delete datum.cpa_actions_num;

      return datum;
    });
  }

  queries(account: TaboolaAccount): Dictionary[] {
    return [];
  }
}
