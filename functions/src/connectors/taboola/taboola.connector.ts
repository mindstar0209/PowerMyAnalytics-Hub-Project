import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TaboolaAccount, TaboolaOAuthProvider} from './taboola.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {hourTime, toShortISO} from '../../../../shared/utils/date/date';
import {taboolaBreakdowns} from './taboola.config';
import * as url from 'url';
import {Request} from 'express';
import {SchemaItem} from '../../utils/schema-maker/schema-maker';
import {BadRequestError} from '../../utils/errors/errors';

export type TaboolaType =
  'campaigns'
  | 'summary_campaigns'
  | 'summary_countries'
  | 'summary_sites'
  | 'summary_platforms'
  | 'summary_audience'
  | 'top_content';

export interface TaboolaReportDataConfig extends ReportDataConfig {
  type: TaboolaType;
  account_id: string;
}

export interface TaboolaSubAccount {
  id: number;
  name: string;
  account_id: string;
  currency: string;
  type: string;
}

export class TaboolaConnector extends DataConnector<TaboolaAccount, TaboolaOAuthProvider, TaboolaReportDataConfig> {
  configMainKey = 'account_id';

  dontFetch = new Set<TaboolaType>(['summary_countries', 'summary_sites', 'summary_platforms', 'summary_audience', 'top_content']);
  dateRangeInvariant = new Set<TaboolaType>(['campaigns']);
  tablesPriority = ['summary_campaigns'];
  tablesJoin = {
    summary_campaigns: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    top_content: {
      campaigns: {
        keys: ['campaign_id']
      }
    }
  };

  // taboola ga is on campaign level only
  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['tracking_code'],
    adCost: ['spent'],
    adClicks: ['clicks'],
    impressions: ['impressions']
  };

  dataStudioConfig = {
    appsScriptId: '1XsvnAhnp7l3X5Ie4A3YrybTtkLCgB46ISYDcjQBXkb54g7T3JsOjtSGl',
    deploymentId: 'AKfycbz4NefnulCw90uuptalLGof2RYfsxKj1jArYGC6SAcYfuD-Slgz_3AjvY5XnW_YZCY',
    templateId: '6887acce-f08a-4d5b-b7df-08604821b425'
  };

  reportTypes: TaboolaType[] = ['summary_campaigns', 'summary_countries', 'summary_sites', 'summary_platforms', 'summary_audience', 'top_content'];

  constructor() {
    super('taboola', new TaboolaOAuthProvider());
  }

  async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, ttl);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountId = config[this.configMainKey];
      console.log('relevantAccountId', relevantAccountId);

      const accounts = (req as any).accountSnapshot.get('accounts') || [];
      const account = accounts.filter(({account_id}: any) => account_id === relevantAccountId);
      if (!account) {
        throw new BadRequestError('You seem to not have access to this taboola account');
      }

      const currency = account.currency || 'USD';

      schema.forEach(f => {
        if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
          f.semantics.semanticType = `CURRENCY_${currency}`
        }
      });
    }

    return schema;
  }

  async accounts(token: Token): Promise<TaboolaSubAccount[]> {
    const accountsReq = await this.provider.request('/users/current/allowed-accounts', token);
    const accounts = accountsReq.results;

    return accounts.map((a: any) => ({
      id: a.id,
      name: a.name,
      account_id: a.account_id,
      currency: a.currency,
      type: a.type
    }))
  }

  private adAccountName(adAccount: TaboolaSubAccount) {
    return adAccount.name + ' (' + adAccount.id + ')'
  }

  getConfigName(account: TaboolaAccount, config: any) {
    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.account_id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: TaboolaAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await AccountsService.update(this.provider.id(account), {accounts});

    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map(a => ({label: this.adAccountName(a), value: a.account_id}))
    }]
  }

  async reportData(account: TaboolaAccount, dateRange: DateRange, config: TaboolaReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {
      start_date: start,
      end_date: end
    };

    let res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        res = await this.provider.request(`/${config.account_id}/campaigns`, account.token);

        report = res.results.map((datum: any) => {
          const utm: any = {};
          const tracking_code = datum.tracking_code;
          // destination_url not always contains utm data. utm_source is required
          if (tracking_code.indexOf('utm_source') > -1) {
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
            tracking_code, // UTM's
            pricing_model: datum.pricing_model,
            cpc: datum.cpc,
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
            utm
          };
        });

        return new DataResponse(report);
      case 'summary_campaigns':
        // campaign level data - daily
        res = await this.provider.request(`/${config.account_id}/reports/campaign-summary/dimensions/campaign_day_breakdown`, account.token, otherParams);

        report = res.results.map((datum: any) => {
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

        return new DataResponse(report);
      case 'summary_countries':
      case 'summary_sites':
      case 'summary_platforms':
      case 'summary_audience':
        // account level data - non daily
        res = await this.provider.request(`/${config.account_id}/reports/campaign-summary/dimensions/${taboolaBreakdowns[config.type]}`, account.token, otherParams);

        report = res.results.map((datum: any) => {
          datum.date = start;

          datum.conversions = datum.cpa_actions_num;
          delete datum.cpa_actions_num;

          if (config.type !== 'summary_audience') {
            datum.conversions_from_clicks = datum.cpa_actions_num_from_clicks;
            delete datum.cpa_actions_num_from_clicks;
            datum.conversions_from_views = datum.cpa_actions_num_from_views;
            delete datum.cpa_actions_num_from_views;
          }

          return datum;
        });

        return new DataResponse(report);
      case 'top_content':
        // items (ads) level data - non daily
        res = await this.provider.request(`/${config.account_id}/reports/top-campaign-content/dimensions/item_breakdown`, account.token, otherParams);

        report = res.results.map((datum: any) => {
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

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: TaboolaAccount) {
    const accounts = account.accounts || [];

    const configs = accounts.map(a => ({account_id: a.account_id}));

    const tasks: Dictionary<Omit<TaboolaReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
