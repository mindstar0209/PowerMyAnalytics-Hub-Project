import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAuth} from '../../../auth/taboola.auth';
import * as url from 'url';
import {TaboolaBaseReportDataConfig} from './_base.taboola.summary.report';
import {getAdAccounts, validateADAccountExist} from './util';

export class TaboolaCampaignsReport extends DateInvariantConnectorReport<TaboolaAccount, TaboolaBaseReportDataConfig> {
  type = 'campaigns';

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaBaseReportDataConfig) {
    validateADAccountExist(account.accounts ?? {}, config.account_id);

    const client = TaboolaAuth.getClient(account);

    const res = await client.requestAllCampaigns(config.account_id);

    return res.map(datum => {
      const utm: any = {};
      const tracking_code = datum['tracking_code'];
      // destination_url not always contains utm data. utm_source is required
      if (tracking_code && tracking_code.indexOf('utm_source') > -1) {
        const params = new url.URLSearchParams(tracking_code);
        utm.source = params.get('utm_source');
        utm.medium = params.get('utm_medium');
        utm.campaign = params.get('utm_campaign');
        utm.content = params.get('utm_content');
        utm.term = params.get('utm_term');
      }

      return {
        campaign_id: datum.id,
        campaign_name: datum.name,
        branding_text: datum.branding_text,
        tracking_code,
        pricing_model: datum.pricing_model,
        campaign_cpc: datum.cpc,
        daily_ad_delivery: datum.daily_ad_delivery_model,
        spending_limit: datum.spending_limit,
        spending_model: datum.spending_limit_model,
        cpa_goal: datum.cpa_goal,
        spent: datum.spent,
        bid_type: datum.bid_type,
        start_date: datum.start_date,
        end_date: datum.end_date,
        is_active: datum.is_active,
        status: datum.status,
        objective: datum.marketing_objective,
        utm,
      };
    });
  }

  queries(account: TaboolaAccount) {
    const adAccounts = getAdAccounts(account.accounts ?? {});

    return adAccounts.map(a => ({account_id: a.id}));
  }
}
