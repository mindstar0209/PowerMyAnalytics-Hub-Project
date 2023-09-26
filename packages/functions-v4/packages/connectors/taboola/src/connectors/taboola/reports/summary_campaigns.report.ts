import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {taboolaDefaultQueries, validateADAccountExist} from './util';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaBaseReportDataConfig} from '../constants';

export class TaboolaSummaryCampaignsReport extends ConnectorReport<TaboolaAccount, TaboolaBaseReportDataConfig> {
  type = 'summary_campaigns';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account, config.account_id);

    const client = TaboolaAuth.getClient(account);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {start_date: start, end_date: end};

    // campaign level data - daily
    const res = await client.summaryByCampaign(config.account_id, otherParams);

    return res.map(datum => {
      datum.campaign_id = datum.campaign;
      delete datum.campaign;
      delete datum.campaigns_num;
      datum.conversions = datum.cpa_actions_num;
      delete datum.cpa_actions_num;
      datum.conversions_from_clicks = datum.cpa_actions_num_from_clicks;
      delete datum.cpa_actions_num_from_clicks;
      datum.conversions_from_views = datum.cpa_actions_num_from_views;
      delete datum.cpa_actions_num_from_views;

      return datum;
    });
  }

  queries(account: TaboolaAccount): Dictionary[] {
    return taboolaDefaultQueries(account);
  }
}
