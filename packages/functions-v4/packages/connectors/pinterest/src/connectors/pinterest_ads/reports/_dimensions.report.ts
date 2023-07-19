import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAuth} from '../../../auth/pinterest.auth';

export interface PinterestAdsDimensionsReportConfig extends ReportDataConfig {
  advertiser_id: string;
  page?: {bookmark: string};
}

export abstract class PinterestAdsDimensionsReport extends DateInvariantConnectorReport<
  PinterestAccount,
  PinterestAdsDimensionsReportConfig
> {
  dateColumns = ['DATE'];

  abstract idKey: string;
  abstract dateFields: string[];
  currencyFields: string[] = [];
  deleteFields: string[] = [];

  reportKeysFix = {
    campaign_id: 'CAMPAIGN_ID',
    ad_group_id: 'AD_GROUP_ID',
    ad_id: 'PIN_PROMOTION_ID',
    pin_id: 'PIN_ID',
  };

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDimensionsReportConfig) {
    const client = PinterestAuth.getClient(account);
    const res = await client.dimensions(config.advertiser_id, this.type as any, {page_size: 250, ...config.page});

    return res.map(datum => {
      datum[this.idKey] = datum.id;
      delete datum.id;

      for (const f of this.dateFields) {
        if (f in datum) {
          datum[f] = new Date(datum[f] * 1000);
        }
      }
      for (const f of this.currencyFields) {
        if (f in datum) {
          datum[f] = datum[f] / 1000000;
        }
      }
      for (const f of this.deleteFields) {
        delete datum[f];
      }

      // fix keys for join
      const fixedKeys: Record<string, string> = {};
      for (const [oldKey, newKey] of Object.entries(this.reportKeysFix)) {
        fixedKeys[newKey] = datum[oldKey] ?? null;
        delete datum[oldKey];
      }

      // preserve legacy key names (v5 -> v4) for all
      datum.advertiser_id = datum.ad_account_id;
      delete datum.ad_account_id;

      // preserve legacy key names (v5 -> v4)
      if (config.type === 'campaigns') {
        datum.campaign_budget_optimization_enabled = datum.is_campaign_budget_optimization;
        delete datum.is_campaign_budget_optimization;

        datum.flexible_daily_budgets_enabled = datum.is_flexible_daily_budgets;
        delete datum.is_flexible_daily_budgets;
      }

      return {...fixedKeys, [this.type.slice(0, -1)]: datum};
    });
  }

  queries(account: PinterestAccount) {
    const advertisers = account.advertisers ?? [];
    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
