import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokAuth} from '../../../auth/tiktok.auth';

export type TikTokAdsDimensionsReportConfig = ReportDataConfig;

export class TikTokAdsDimensionsReport extends DateInvariantConnectorReport<
  TikTokAccount,
  TikTokAdsDimensionsReportConfig
> {
  type = 'ads_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsDimensionsReportConfig) {
    // const client = TikTokAuth.getClient(account);

    // TODO
    /*
            const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
        if (!adAccount) {
            throw new UnrecoverableError('Ad account not found');
        }
        const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        let req, res, report, otherParams;
        switch (config.type) {
            case 'ads':
            case 'ads_age_gender':
            case 'ads_country_code':
            case 'ads_platform':
            case 'ads_placement':
                let dimensions = [];
                let granularity = 'stat_time_day';
                let metrics = [];
                let reportType, level;
                reportType = 'AUDIENCE';
                level = 'AUCTION_ADVERTISER';
                if (config.type === 'ads') {
                    reportType = 'BASIC';
                    level = 'AUCTION_AD';
                    metrics = tiktok_config_1.tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);
                    dimensions.push('ad_id');
                    if (config.fields && config.fields.includes('reach')) {
                        granularity = config.fields.includes('date') ? 'stat_time_day' : null;
                        const possibleLevels = (0, subset_fields_1.subsetFields)(tiktok_config_1.tiktokDimensions['ads'], config.fields);
                        const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
                        level = tiktok_config_1.tiktokLevels[levelDimension];
                        dimensions = [levelDimension];
                        const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
                        const metricsFields = (0, subset_fields_1.subsetFields)(tiktok_config_1.tiktokAdsMetrics, config.fields);
                        metrics = metricsDimensions.concat(metricsFields);
                    }
                }
                else {
                    // Audience breakdowns
                    metrics = tiktok_config_1.tiktokAudienceMetrics;
                    dimensions.push('advertiser_id');
                    dimensions = dimensions.concat(tiktok_config_1.tiktokDimensions[config.type]);
                }
                if (granularity) {
                    dimensions.push(granularity);
                }
                otherParams = Object.assign({ advertiser_id: config.account_id, report_type: reportType, data_level: level, start_date: start, end_date: end, metrics: this.arrayToString(metrics), dimensions: this.arrayToString(dimensions), page_size: 1000 }, config.page);
                // https://ads.tiktok.com/marketing_api/docs?id=1740302848100353
                req = await this.provider.request('report/integrated/get/', account.token, otherParams);
                res = req.data.list;
                report = res.map((datum) => {
                    datum.dimensions.date = datum.dimensions.stat_time_day || start;
                    delete datum.dimensions.stat_time_day;
                    if (config.type === 'ads_placement') {
                        datum.dimensions.placement_id = datum.dimensions.placement; // Preserve the original field name
                        delete datum.placement;
                    }
                    datum.metrics.real_time_result =
                        datum.metrics.real_time_result === '-' ? null : datum.metrics.real_time_result;
                    const allFields = Object.assign(Object.assign({}, datum.metrics), datum.dimensions);
                    const array = ['gender', 'age', 'country_code', 'platform', 'placement'];
                    array.forEach(f => (allFields[f] === 'None' ? (allFields[f] = null) : allFields[f]));
                    return allFields;
                });
                // readable audience dimensions
                if (reportType === 'AUDIENCE') {
                    Object.keys(tiktok_config_1.tiktokAudience).forEach(d => {
                        if (dimensions.includes(d.split('_')[0])) {
                            // placement is actually placement_id
                            report.forEach(datum => {
                                datum[d] = tiktok_config_1.tiktokAudience[d][datum[d]] || (0, readable_name_1.readableName)(datum[d]);
                            });
                        }
                    });
                }
                // generate null rows for dates that not in the report
                if (!config.page) {
                    // padding only on first page with start and end date
                    report = report.concat([{ date: (0, date_1.toShortISO)(dateRange.start) }, { date: (0, date_1.toShortISO)(dateRange.end) }]);
                }
                return new DataResponse(report, req.extras);
            case 'campaigns_dimensions':
                otherParams = Object.assign({ advertiser_id: config.account_id, page_size: 1000 }, config.page);
                req = await this.provider.request('campaign/get/', account.token, otherParams);
                res = req.data.list;
                report = res.map((datum) => {
                    delete datum.advertiser_id;
                    datum.status = tiktok_config_1.tiktokStatus[config.type][datum.secondary_status];
                    datum.budget_mode = (0, readable_name_1.readableName)(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX
                    datum.opt_status = tiktok_config_1.tiktokOnOffStatus[datum.operation_status];
                    return datum;
                });
                return new DataResponse(report, req.extras);
            case 'adsgroups_dimensions':
                otherParams = Object.assign({ advertiser_id: config.account_id, page_size: 1000 }, config.page);
                // https://ads.tiktok.com/marketing_api/docs?id=1739314558673922
                req = await this.provider.request('adgroup/get/', account.token, otherParams);
                res = req.data.list;
                report = res.map((datum) => {
                    const adGroupData = (0, lodash_1.pick)(datum, [
                        'create_time',
                        'modify_time',
                        'schedule_start_time',
                        'schedule_end_time',
                        'schedule_type',
                        'adgroup_id',
                        'campaign_id',
                        'adgroup_name',
                        'bid_type',
                        'conversion_bid',
                        'budget',
                        'budget_mode',
                    ]);
                    adGroupData.optimize_goal = datum.optimization_goal;
                    adGroupData.bid = datum.bid_price;
                    adGroupData.adgroup_status = tiktok_config_1.tiktokStatus[config.type][datum.secondary_status];
                    adGroupData.budget_mode = (0, readable_name_1.readableName)(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX
                    return adGroupData;
                });
                return new DataResponse(report, req.extras);
            case 'ads_dimensions':
                otherParams = Object.assign({ advertiser_id: config.account_id, filtering: JSON.stringify({ primary_status: 'STATUS_ALL' }), page_size: 1000 }, config.page);
                // https://ads.tiktok.com/marketing_api/docs?id=1735735588640770
                req = await this.provider.request('ad/get/', account.token, otherParams);
                res = req.data.list;
                report = res.map((datum) => {
                    const adData = (0, lodash_1.pick)(datum, [
                        'ad_id',
                        'adgroup_id',
                        'campaign_id',
                        'create_time',
                        'modify_time',
                        'landing_page_url',
                        'ad_text',
                        'ad_name',
                        'call_to_action',
                    ]);
                    adData.ad_status = tiktok_config_1.tiktokStatus[config.type][datum.secondary_status];
                    // TODO host for images ids (need to be tested): https://p21-ad-sg.ibyteimg.com/origin/${image_id}
                    // TODO: http://p0.ipstatp.com/origin/${image_id}
                    adData.image_url = `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`;
                    return adData;
                });
                return new DataResponse(report, req.extras);
            case 'balance':
                report = [
                    {
                        date: (0, date_1.toShortISO)(new Date()),
                        balance: adAccount.balance,
                    },
                ];
                return new DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: TikTokAccount) {
    // TODO
    /*
            const accounts = account.advertisers || [];
        const configs = accounts.map(a => ({ account_id: a.id }));
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
