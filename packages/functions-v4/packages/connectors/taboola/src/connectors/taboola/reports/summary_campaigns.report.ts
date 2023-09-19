import {DateRange} from '@pma/shared/interfaces/date-range';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {TaboolaBaseSummaryReport, TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {getAdAccounts, validateADAccountExist} from './util';

export class TaboolaSummaryCampaignsReport extends TaboolaBaseSummaryReport {
  type = 'summary_campaigns';
  taboolaType = '';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account.accounts ?? {}, config.account_id);

    const client = TaboolaAuth.getClient(account);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {start_date: start, end_date: end};

    // campaign level data - daily
    const res = await client.requestCampaignSummary(config.account_id, otherParams);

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
    const adAccounts = getAdAccounts(account.accounts ?? {});

    return adAccounts.map(a => ({account_id: a.id}));
  }
}
