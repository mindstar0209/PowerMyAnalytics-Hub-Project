import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';

export type SnapchatStatsGenderAgeBucketReportConfig = ReportDataConfig;

export class SnapchatStatsGenderAgeBucketReport extends ConnectorReport<
  SnapchatAccount,
  SnapchatStatsGenderAgeBucketReportConfig
> {
  type = 'stats_gender_age_bucket';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = Infinity;

  isDateRangeExclusive = true;

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatStatsGenderAgeBucketReportConfig) {
    // const client = SnapchatAuth.getClient(account);

    // TODO
    /*
            const adAccount = (account.adAccounts || []).find(a => a.id === config.ad_account);
        if (!adAccount) {
            throw new UnrecoverableError('Ad account not found');
        }
        // use adAccount timezone (API demands)
        const timezone = adAccount.timezone;
        const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
        const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();
        let req, res, report, windows, action_report_time;
        switch (config.type) {
            case 'campaigns':
                req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/campaigns`, account.token, 'campaigns', {
                    limit: 1000,
                }, Boolean(config.page));
                res = req.data.campaigns;
                report = res.map((entity) => {
                    const fixed = entity['campaign'];
                    fixed.campaign_id = fixed.id;
                    fixed.campaign_name = fixed.name;
                    fixed.campaign_status = fixed.status;
                    fixed.campaign_daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null; // name changed because of join - common field with adsquads
                    fixed.lifetime_spend_cap = fixed.lifetime_spend_cap_micro ? fixed.lifetime_spend_cap_micro / 1000000 : null;
                    delete fixed.id;
                    delete fixed.name;
                    delete fixed.status;
                    delete fixed.daily_budget_micro;
                    delete fixed.lifetime_spend_cap_micro;
                    delete fixed.ad_account_id; // got 'ad_account' from config
                    return fixed;
                });
                return new DataResponse(report, req.extras);
            case 'adsquads':
                req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/adsquads`, account.token, 'adsquads', {
                    limit: 1000,
                }, Boolean(config.page));
                res = req.data.adsquads;
                report = res.map((entity) => {
                    const fixed = entity['adsquad'];
                    fixed.ad_squad_id = fixed.id;
                    fixed.ad_squad_name = fixed.name;
                    fixed.ad_squad_status = fixed.status;
                    fixed.daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null;
                    fixed.bid = fixed.bid_micro ? fixed.bid_micro / 1000000 : null;
                    delete fixed.id;
                    delete fixed.name;
                    delete fixed.status;
                    delete fixed.daily_budget_micro;
                    delete fixed.bid_micro;
                    if ('targeting' in fixed) {
                        delete fixed.targeting;
                    }
                    return fixed;
                });
                return new DataResponse(report, req.extras);
            case 'ads':
                req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/ads`, account.token, 'ads', {
                    limit: 1000,
                }, Boolean(config.page));
                res = req.data.ads;
                report = res.map((entity) => {
                    const fixed = entity['ad'];
                    fixed.ad_id = fixed.id;
                    fixed.ad_name = fixed.name;
                    delete fixed.id;
                    delete fixed.name;
                    if ('review_status_reasons' in fixed) {
                        fixed.review_status_reasons = fixed.review_status_reasons.join(' ');
                    }
                    return fixed;
                });
                return new DataResponse(report, req.extras);
            case 'creatives':
                req = await this.provider.request(config.page || `adaccounts/${config.ad_account}/creatives`, account.token, 'creatives', {
                    limit: 1000,
                }, Boolean(config.page));
                res = req.data.creatives;
                report = res.map((entity) => {
                    const fixed = entity['creative'];
                    fixed.creative_id = fixed.id;
                    fixed.creative_name = fixed.name;
                    delete fixed.id;
                    delete fixed.name;
                    if ('composite_properties' in fixed) {
                        delete fixed.composite_properties;
                    }
                    const utm = {};
                    if ('web_view_properties' in fixed) {
                        fixed.destination_url = fixed.web_view_properties.url;
                        // destination_url not always contains utm data. utm_source is required
                        if (fixed.destination_url.indexOf('utm_source') > -1) {
                            const params = new url.URLSearchParams(url.parse(fixed.destination_url).query || undefined);
                            utm.source = params.get('utm_source');
                            utm.medium = params.get('utm_medium');
                            utm.campaign = params.get('utm_campaign');
                            utm.content = params.get('utm_content');
                            utm.term = params.get('utm_term');
                        }
                        delete fixed.web_view_properties;
                    }
                    return Object.assign(Object.assign({}, fixed), { utm });
                });
                return new DataResponse(report, req.extras);
            // stats in ads level. join with tables campaigns and adsquads to get other levels
            case 'stats':
                let granularity = 'DAY', breakdown = 'ad';
                if (config.fields) {
                    granularity = !config.fields.includes('date') ? 'TOTAL' : 'DAY';
                    breakdown = this.requestLevel(config.fields);
                }
                action_report_time = config.conversion_type ? config.conversion_type : 'conversion';
                windows = this.extractAttributionWindow(config.attribution_windows);
                req = await this.provider.request(`adaccounts/${config.ad_account}/stats`, account.token, 'stats', Object.assign(Object.assign({ action_report_time }, windows), { granularity,
                    breakdown, conversion_source_types: 'total,web,app,offline', start_time: start, end_time: end, fields: (0, subset_fields_1.subsetFields)(snapchat_config_1.snapchatCoreMetrics.concat(snapchat_config_1.snapchatConversionMetrics).concat(snapchat_config_1.snapchatAdditionalMetrics), config.fields).join(',') }));
                res = req.data;
                report = this.buildData(res, granularity, breakdown);
                return new DataResponse(report);
            // Total by date range - in campaign level
            case 'stats_country':
            case 'stats_region':
            case 'stats_gender_age_bucket':
                action_report_time = config.conversion_type ? config.conversion_type : 'conversion';
                windows = this.extractAttributionWindow(config.attribution_windows);
                req = await this.provider.request(`adaccounts/${config.ad_account}/stats`, account.token, 'stats', Object.assign(Object.assign({ action_report_time }, windows), { granularity: 'TOTAL', breakdown: 'campaign', report_dimension: snapchat_config_1.snapchatBreakdownDimensions[config.type], conversion_source_types: 'total,web,app,offline', start_time: start, end_time: end, fields: (0, subset_fields_1.subsetFields)(snapchat_config_1.snapchatBreakdownMetrics.concat(snapchat_config_1.snapchatConversionMetrics), config.fields).join(',') }));
                res = req.data.total_stats[0].total_stat;
                report = this.buildDataTotal(res, config.type);
                return new DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: SnapchatAccount) {
    // TODO
    /*
            const adAccounts = account.adAccounts || [];
        const configs = adAccounts.map(a => ({ ad_account: a.id }));
        const attributionsConfigs = adAccounts.map(a => ({
            ad_account: a.id,
            attribution_windows: '',
            conversion_type: '',
        }));
        const tasks = {};
        snapchat_config_1.snapchatAccountReportTypes.forEach(t => (tasks[t] = configs));
        snapchat_config_1.snapchatAttributionReportTypes.forEach(t => (tasks[t] = attributionsConfigs));
        return tasks;
    */
    return [];
  }
}
