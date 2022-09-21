import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';

export type PinterestAdsInsightsReportConfig = ReportDataConfig;

export abstract class PinterestAdsInsightsReport extends DateInvariantConnectorReport<
  PinterestAccount,
  PinterestAdsInsightsReportConfig
> {
  type = 'campaigns';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsInsightsReportConfig) {
    // TODO
    /*
            let req, res;
        switch (config.type) {
            case 'campaigns':
            case 'ad_groups':
            case 'ads':
                req = await this.provider.request(`ads/v4/advertisers/${config.advertiser_id}/${config.type}`, account.token, Object.assign({ page_size: 250 }, config.page));
                res = req.data.map((datum) => {
                    datum[pinterest_config_1.pinterestAdsKeys[config.type]] = datum.id;
                    // build data
                    pinterest_config_1.pinterestAdsDateFields[config.type].forEach(f => {
                        datum[f] = datum[f] ? new Date(datum[f] * 1000) : null;
                    });
                    pinterest_config_1.pinterestAdsMicroCurrencyFields[config.type].forEach(f => {
                        datum[f] = datum[f] ? datum[f] / 1000000 : null;
                    });
                    pinterest_config_1.pinterestAdsToDeleteFields[config.type].forEach(f => {
                        delete datum[f];
                    });
                    // fix keys for join
                    const fixedKeys = {};
                    Object.keys(pinterest_config_1.pinterestAdsAnalyticsKeys).forEach(key => {
                        fixedKeys[pinterest_config_1.pinterestAdsAnalyticsKeys[key]] = datum[key] ? datum[key] : null;
                        delete datum[key];
                    });
                    return Object.assign(Object.assign({}, fixedKeys), { [config.type.slice(0, -1)]: datum });
                });
                // UTMs
                if (config.type === 'ads') {
                    res.forEach((datum) => {
                        const utm = {};
                        if (datum.ad.destination_url.indexOf('utm_source') > -1) {
                            const params = new url.URLSearchParams(url.parse(datum.ad.destination_url).query || undefined);
                            utm.source = params.get('utm_source');
                            utm.medium = params.get('utm_medium');
                            utm.campaign = params.get('utm_campaign');
                            utm.content = params.get('utm_content');
                            utm.term = params.get('utm_term');
                        }
                        datum.utm = utm;
                    });
                }
                return new data_response_1.DataResponse(res, req.extras);
            case 'analytics_advertiser':
            case 'analytics_campaigns':
            case 'analytics_adgroups':
            case 'analytics':
                const fields = (0, subset_fields_1.subsetFields)(pinterest_config_1.pinterestAdsAnalyticsDimensions[config.type].concat(pinterest_config_1.pinterestAdsAnalyticsFields).concat(pinterest_config_1.pinterestAdsAnalyticsCurrencyFields), config.fields);
                let granularity = 'DAY';
                if (config.fields) {
                    granularity = !(config.fields.includes(this.dateColumn)) ? 'TOTAL' : 'DAY';
                }
                // extract windows
                const [click, engage, view] = config.attributions ? config.attributions.split('/') : ['30', '30', '30'];
                const body = {
                    granularity,
                    level: pinterest_config_1.pinterestAdsAnalyticsLevel[config.type],
                    click_window_days: `DAYS_${click}`,
                    engagement_window_days: `DAYS_${engage}`,
                    view_window_days: `DAYS_${view}`,
                    conversion_report_time: config.conversion_report_time ? config.conversion_report_time : 'TIME_OF_AD_ACTION',
                    start_date: (0, date_1.toShortISO)(dateRange.start),
                    end_date: (0, date_1.toShortISO)(dateRange.end),
                    columns: fields
                };
                const asyncReq = await this.provider.asyncRequest(`ads/v4/advertisers/${config.advertiser_id}/delivery_metrics/async`, account.token, body);
                return new data_response_1.AsyncDataResponse(asyncReq);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: PinterestAccount) {
    const advertisers = account.advertisers ?? [];
    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
