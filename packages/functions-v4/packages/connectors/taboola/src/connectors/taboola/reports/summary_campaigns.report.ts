import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaAuth} from '../../../auth/taboola.auth';

export type TaboolaSummaryCampaignsReportConfig = ReportDataConfig;

export class TaboolaSummaryCampaignsReport extends ConnectorReport<
  TaboolaAccount,
  TaboolaSummaryCampaignsReportConfig
> {
  type = 'summary_campaigns';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: TaboolaAccount, dateRange: DateRange, config: TaboolaSummaryCampaignsReportConfig) {
    // const client = TaboolaAuth.getClient(account);

    // TODO
    /*
            const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        const otherParams = {
            start_date: start,
            end_date: end,
        };
        let res, report;
        switch (config.type) {
            case 'campaigns':
                res = await this.provider.request(`/${config.account_id}/campaigns`, account.token);
                report = res.results.map((datum) => {
                    const utm = {};
                    const tracking_code = datum.tracking_code;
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
                return new DataResponse(report);
            case 'summary_campaigns':
                // campaign level data - daily
                res = await this.provider.request(`/${config.account_id}/reports/campaign-summary/dimensions/campaign_day_breakdown`, account.token, otherParams);
                report = res.results.map((datum) => {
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
                res = await this.provider.request(`/${config.account_id}/reports/campaign-summary/dimensions/${taboola_config_1.taboolaBreakdowns[config.type]}`, account.token, otherParams);
                report = res.results.map((datum) => {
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
                report = res.results.map((datum) => {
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
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: TaboolaAccount) {
    // TODO
    /*
            const accounts = Object.keys(this.accounts(account.accounts || {}));
        const configs = accounts.map(a => ({ account_id: a }));
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
