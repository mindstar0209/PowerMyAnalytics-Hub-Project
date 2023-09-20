import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {taboolaDefaultQueries, validateADAccountExist} from './util';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaBaseReportDataConfig} from '../constants';

export class TaboolaTopContentReport extends ConnectorReport<TaboolaAccount, TaboolaBaseReportDataConfig> {
  type = 'top_content';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account, config.account_id);

    const client = TaboolaAuth.getClient(account);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {start_date: start, end_date: end};

    // items (ads) level data - non daily
    const res = await client.topContent(config.account_id, otherParams);

    return res.map(datum => {
      datum.date = start;
      datum.item_id = datum.item;
      delete datum.item;
      datum.campaign_id = datum.campaign;
      delete datum.campaign;
      datum.conversions = datum.actions;
      delete datum.actions;
      datum.conversions_from_clicks = datum.actions_num_from_clicks;
      delete datum.actions_num_from_clicks;
      datum.conversions_from_views = datum.actions_num_from_views;
      delete datum.actions_num_from_views;
      // 'conversion rate' formula rename
      delete datum.cvr;
      delete datum.cvr_clicks;
      delete datum.cvr_views;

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
