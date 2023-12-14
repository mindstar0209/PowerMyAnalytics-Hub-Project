import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';

export type FacebookAdsInsightsReportConfig = ReportDataConfig;

export class FacebookAdsInsightsReport extends ConnectorReport<FacebookAdsAccount, FacebookAdsInsightsReportConfig> {
  type = 'insights';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = Infinity;

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
    adsets: {isUnique: true, keys: ['adset_id']},
    ads: {isUnique: true, keys: ['ad_id']},
  };

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsInsightsReportConfig) {
    // const client = FacebookAdsAuth.getClient(account);

    // TODO
    /*
            let start = dateRange.start;
        const end = dateRange.end;
        const limit = (config.page ? config.page.limit : null) || (config.type === 'adsets' ? 100 : 500);
        const after = config.page ? config.page.after || undefined : undefined;
        let pixels, fields, level, earliest;
        switch (config.type) {
            case 'insights': // ad/adset level (for sure no aggregation across attribution settings)
            case 'campaign_insights':
            case 'account_insights':
                // (#3018) The start date of the time range cannot be beyond 37 months from the current date
                earliest = new Date(new Date().getTime() - 37 * date_1.monthTime);
                if (start < earliest) {
                    start = earliest;
                }
                if (start > end) {
                    return new DataResponse([{ date: (0, date_1.toShortISO)(dateRange.start) }, { date: (0, date_1.toShortISO)(dateRange.end) }]);
                }
                if (config.fields && (config.fields.indexOf('custom') > -1 || config.fields.indexOf('results') > -1)) {
                    config.fields.push('actions');
                    config.fields.push('action_values');
                    config.fields.push('unique_actions');
                }
                // Ask for attribution windows if not "none"
                // const windows = config.action_attribution_windows === 'none' ? [] :
                //   ['1d_click', '7d_click', '28d_click', '1d_view', '7d_view', '28d_view'];
                console.log('insightsFields', config.fields);
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.insightsFields, config.fields);
                const fieldsLiveBreakdowns = (0, subset_fields_1.subsetFields)(facebook_config_1.liveBreakdowns, config.fields);
                const breakdowns = config.fields
                    ? config.fields.filter(f => facebook_config_1.availableBreakdowns.has(f)).concat(fieldsLiveBreakdowns)
                    : [];
                // Breakdown constraint.
                if (breakdowns.indexOf('platform_position') > -1 && breakdowns.indexOf('publisher_platform') === -1) {
                    breakdowns.push('publisher_platform');
                }
                const actionBreakdowns = this.getActionBreakdowns(config);
                // Breakdown constraint.
                if (actionBreakdowns.length > 0 && actionBreakdowns.indexOf('action_type') === -1) {
                    actionBreakdowns.push('action_type');
                }
                switch (config.type) {
                    case 'insights':
                        level = this.insightsLevel(config.fields || fields);
                        break;
                    case 'campaign_insights':
                        level = 'campaign';
                        break;
                    case 'account_insights':
                        level = 'account';
                        break;
                }
                const reqParams = {
                    // action_attribution_windows: windows, // removed because it affect the reporting #2737
                    level,
                    time_increment: this.timeIncrement(config.fields || fields),
                    time_range: {
                        since: (0, date_1.toShortISO)(start),
                        until: (0, date_1.toShortISO)(end),
                    },
                    breakdowns: breakdowns.join(','),
                    action_breakdowns: actionBreakdowns.join(','),
                };
                if (config.action_attribution_setting === 'account') {
                    reqParams.use_account_attribution_setting = 'true';
                }
                else {
                    reqParams.use_unified_attribution_setting = 'true'; // Get the data the way the user sees it in the UI
                }
                const req = await this.provider.asyncRequest(config.account + '/insights', account.token, fields, reqParams);
                return new AsyncDataResponse(req);
            case 'creatives':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.creativesFields, config.fields);
                const creatives = await this.provider.request(config.account + '/adcreatives', account.token, fields, { limit }, false, after);
                const creativesData = creatives.data.map((d) => {
                    if (d.id) {
                        d.creative_id = d.id;
                        delete d.id;
                    }
                    // For sponsored posts
                    if (d.asset_feed_spec) {
                        // #2182
                        d.title = d.title
                            ? d.title
                            : d.asset_feed_spec.titles
                                ? d.asset_feed_spec.titles[0]
                                    ? d.asset_feed_spec.titles[0].text
                                    : undefined
                                : undefined;
                        d.body = d.body
                            ? d.body
                            : d.asset_feed_spec.bodies
                                ? d.asset_feed_spec.bodies[0]
                                    ? d.asset_feed_spec.bodies[0].text
                                    : undefined
                                : undefined;
                    }
                    // figure out creative image hash
                    if (!d.image_hash) {
                        // #2347 and #2323
                        if (d.object_story_spec) {
                            if (d.object_story_spec.video_data) {
                                d.image_hash = d.object_story_spec.video_data.image_hash;
                            }
                            else if (d.object_story_spec.link_data && d.object_story_spec.link_data.child_attachments) {
                                d.image_hash = d.object_story_spec.link_data.child_attachments[0].image_hash;
                            }
                        }
                        if (d.asset_feed_spec) {
                            if (d.asset_feed_spec.images) {
                                d.image_hash = d.asset_feed_spec.images[0].hash;
                            }
                            if (d.asset_feed_spec.videos) {
                                // #2786
                                d.image_url_old = d.asset_feed_spec.videos[0].thumbnail_url;
                            }
                        }
                    }
                    // add post link
                    if (d.effective_object_story_id) {
                        // #2443
                        const [page, post] = d.effective_object_story_id.split('_');
                        d.link_to_post = `https://www.facebook.com/${page}/posts/${post}/`;
                    }
                    this.creativeUTMParams(d);
                    return d;
                });
                return new DataResponse(creativesData, creatives.extras);
            case 'ads':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.adsFields, config.fields);
                let ads;
                try {
                    ads = await this.provider.request(config.account + '/ads', account.token, fields, {
                        effective_status: facebook_config_1.effectiveStatus,
                        limit,
                    }, false, after);
                }
                catch (e) {
                    // Ads can fail if requesting preview link.
                    if (e.message === 'Unsupported request - method type: get' && fields.includes('preview_shareable_link')) {
                        // https://github.com/Power-My-Analytics/issues/issues/2401
                        // if (limit === 1) { This solution is in comment because it split to a lot of tasks of 1 ad and it never ends
                        fields = fields.filter(f => f !== 'preview_shareable_link');
                        ads = await this.provider.request(config.account + '/ads', account.token, fields, {
                            effective_status: facebook_config_1.effectiveStatus,
                            limit,
                        }, false, after);
                        // } else {
                        //   // split until got into a single ad that errored with preview_shareable_link
                        //   return new DataResponse(
                        //     [],
                        //     [
                        //       new PaginationComplexResponse({
                        //         ...config.page,
                        //         limit: Math.floor(limit / 2),
                        //       }),
                        //     ]
                        //   );
                        // }
                    }
                    else {
                        throw e;
                    }
                }
                const adsData = ads.data.map((d) => {
                    if (d.id) {
                        d.ad_id = d.id;
                        delete d.id;
                        d.ad_status = d.status;
                        delete d.status;
                    }
                    return d;
                });
                return new DataResponse(adsData, ads.extras);
            case 'adsets':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.adsetsFields.concat(facebook_config_1.adsetsCurrencyFields), config.fields);
                const adsets = await this.provider.request(config.account + '/adsets', account.token, fields, {
                    effective_status: facebook_config_1.effectiveStatus,
                    limit,
                }, false, after);
                const adsetsData = adsets.data.map((d) => {
                    if (d.id) {
                        d.adset_id = d.id;
                        delete d.id;
                    }
                    // Extract attribution settings
                    const clickWindow = d.attribution_spec
                        ? d.attribution_spec.find(({ event_type }) => event_type === 'CLICK_THROUGH')
                        : null;
                    d.click_attribution = clickWindow ? clickWindow.window_days : 0;
                    const viewWindow = d.attribution_spec
                        ? d.attribution_spec.find(({ event_type }) => event_type === 'VIEW_THROUGH')
                        : null;
                    d.view_attribution = viewWindow ? viewWindow.window_days : 0;
                    delete d.attribution_spec;
                    // Update fields names
                    d.adset_name = d.name;
                    delete d.name;
                    d.stop_time = d.end_time; // Don't remove end_time, people might be using
                    facebook_config_1.adsetsCurrencyFields.forEach(f => {
                        d[`adset_${f}`] = d[f] ? Number(d[f]) / 100 : null;
                        delete d[f];
                    });
                    // This field can be very long
                    if (d.promoted_object && d.promoted_object.pixel_rule) {
                        delete d.promoted_object.pixel_rule;
                    }
                    return d;
                });
                return new DataResponse(adsetsData, adsets.extras);
            case 'campaigns':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.campaignsFields.concat(facebook_config_1.campaignsCurrencyFields), config.fields);
                const campaigns = await this.provider.request(config.account + '/campaigns', account.token, fields, {
                    effective_status: facebook_config_1.effectiveStatus,
                    limit,
                }, false, after);
                const campaignsData = campaigns.data.map((c) => {
                    c.campaign_id = c.id;
                    c.campaign_name = c.name;
                    c.campaign_status = c.status;
                    delete c.id;
                    delete c.name;
                    delete c.status;
                    facebook_config_1.campaignsCurrencyFields.forEach(f => (c[f] = c[f] ? Number(c[f]) / 100 : null));
                    return c;
                });
                return new DataResponse(campaignsData, campaigns.extras);
            case 'images':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.imagesFields, config.fields);
                const images = await this.provider.request(config.account + '/adimages', account.token, fields, { limit }, false, after);
                const imagesData = images.data.map((d) => ({
                    image_hash: d.hash,
                    image_url: d.permalink_url,
                }));
                return new DataResponse(imagesData, images.extras);
            case 'pixels_list':
                fields = (0, subset_fields_1.subsetFields)(facebook_config_1.pixelsFields, config.fields, ['creation_time']);
                pixels = await this.getPixels(config.account, account.token, fields);
                const pixelsListData = pixels.map((p) => {
                    const id = p.id;
                    delete p.id;
                    return Object.assign({ pixel_id: id, date: (0, date_1.toShortISO)(new Date(p.creation_time)) }, p);
                });
                return new DataResponse(pixelsListData);
            case 'pixels_data':
                // TODO Make this async somehow
                const today = new Date();
                earliest = new Date(today.getTime() - date_1.weekTime);
                if (start < earliest) {
                    start = earliest;
                }
                if (start > end) {
                    return new DataResponse([]);
                }
                pixels = await this.getPixels(config.account, account.token);
                const pixelsData = pixels.map(async ({ id, name }) => {
                    const res = await this.provider.request(id + '/stats', account.token, [], {
                        aggregation: 'event',
                        start_time: Math.floor(start.getTime() / 1000),
                        end_time: Math.floor(end.getTime() / 1000),
                    });
                    return res.data.map((datum) => (Object.assign({ pixel_id: id, name: name, date: (0, date_1.toShortISO)(new Date(datum.start_time)) }, this.buildPixelsData(datum, 'value', ['count'], 'count', facebook_config_1.standardEvents)[0])));
                });
                const data = await Promise.all(pixelsData);
                return new DataResponse(data.reduce((a, b) => a.concat(b), []));
            default:
                throw new Error('Must supply valid report type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: FacebookAdsAccount) {
    // TODO
    /*
            const accounts = account.accounts || [];
        const tasks = {};
        accountReportTypes.forEach(t => (tasks[t] = accounts.map(a => ({ account: a.id }))));
        attributionReportTypes.forEach(t => (tasks[t] = accounts.map(a => ({
            account: a.id,
            action_attribution_setting: null,
        }))));
        // On the account level, also cache account attribution setting
        // tasks.account_insights = tasks.account_insights.concat(accounts.map(a => ({
        //   account: a.id,
        //   action_attribution_setting: 'account'
        // })));
        return tasks;
    */
    return [];
  }
}
