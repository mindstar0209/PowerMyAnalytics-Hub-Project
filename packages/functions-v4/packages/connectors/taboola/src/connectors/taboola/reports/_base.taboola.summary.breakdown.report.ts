import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaAccount} from '../../../taboola.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';
import {taboolaDefaultQueries, validateADAccountExist} from './util';
import {TaboolaBaseReportDataConfig} from '../constants';

export abstract class TaboolaBaseSummaryBreakdownReport extends ConnectorReport<
  TaboolaAccount,
  TaboolaBaseReportDataConfig
> {
  abstract taboolaType: string;

  buildDatum(datum: any) {
    datum.conversions_from_clicks = datum.cpa_actions_num_from_clicks;
    delete datum.cpa_actions_num_from_clicks;
    datum.conversions_from_views = datum.cpa_actions_num_from_views;
    delete datum.cpa_actions_num_from_views;
  }

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account, config.account_id);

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

      this.buildDatum(datum);

      return datum;
    });
  }

  queries(account: TaboolaAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: TaboolaAccount): Dictionary[] {
    return taboolaDefaultQueries(account);
  }
}
