import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';

export type HubspotLineItemsReportConfig = ReportDataConfig;

export class HubspotLineItemsReport extends LifetimeConnectorReport<HubspotAccount, HubspotLineItemsReportConfig> {
  type = 'line_items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['createdate']; // TODO remove if default
  groupKeys = ['line_item_hs_object_id'];

  maxReportDays = Infinity;

  isDateRangeExclusive = true;

  joins = {deals: {isUnique: true, keys: ['deal_hs_object_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubspotLineItemsReportConfig) {
    // const client = HubspotAuth.getClient(account);

    // TODO
    /*
            const dateStart = (0, date_1.toShortISO)(dateRange.start);
        const start = dateStart.split('-').join('');
        const end = (0, date_1.toShortISO)(dateRange.end).split('-').join('');
        const today = (0, date_1.toShortISO)(new Date());
        let customProperties, customPropertiesSet, properties;
        let req, res, report, body;
        // Custom Objects reports
        if (account.customObjects && config.type in account.customObjects) {
            if (config.fields) {
                // Custom objects should behave as dateRangeExclusive tables
                dateRange.exclusive = true;
                dateRange.end.setDate(dateRange.end.getDate() + 1);
                properties = config.fields.map(f => f.slice(config.type.length + 1)).filter(Boolean);
                body = this.creatBody(config, dateRange, properties);
                // https://developers.hubspot.com/docs/api/crm/search
                req = await this.provider.request(`crm/v3/objects/${account.customObjects[config.type].id}/search`, account.token, config.type, {}, body, 'POST');
                if (Array.isArray(req.data)) {
                    // case of split date range
                    return req;
                }
                res = req.data.results;
                const dealOwners = account.dealOwners || {};
                report = res
                    .map((entity) => entity.properties)
                    .map((datum) => {
                    const date = datum.hs_createdate;
                    // resolve ids
                    if (datum.hubspot_owner_id) {
                        datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];
                    }
                    // add custom object table name as fields prefix
                    datum = { [config.type]: datum };
                    datum.date = date;
                    return datum;
                });
                return new DataResponse(report, req.extras, account.timezone);
            }
            return new DataResponse([]);
        }
        // Other reports
        switch (config.type) {
            case 'lists': // lifetime
                req = await this.provider.request('contacts/v1/lists', account.token, 'lists', Object.assign({ count: 250 }, config.page));
                res = req.data.lists;
                report = res.map((datum) => {
                    return {
                        date: today,
                        list_id: datum.listId,
                        list_name: datum.name,
                        list_type: datum.listType,
                        lastSizeChangeAt: new Date(datum.metaData.lastSizeChangeAt),
                        size: datum.metaData.size,
                    };
                });
                return new DataResponse(report, req.extras);
            case 'emails_stats': // lifetime
                req = await this.provider.request('marketing-emails/v1/emails/with-statistics', account.token, 'emails', Object.assign({ limit: 300 }, config.page));
                res = req.data.objects.filter((r) => r.stats);
                report = res.map((datum) => (Object.assign(Object.assign({ date: today, publishDate: new Date(datum.publishDate), campaignName: datum.campaignName, campaignUtm: datum.campaignUtm, type: datum.emailType, name: datum.name, primaryEmailCampaignId: datum.primaryEmailCampaignId, reportId: datum.id, subject: datum.subject, url: datum.url, fromName: datum.fromName, replyTo: datum.replyTo }, datum.stats.counters), { open_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.open_device_type), click_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.click_device_type) })));
                return new DataResponse(report, req.extras);
            // ask about daily aggregation - https://community.hubspot.com/t5/APIs-Integrations/Get-month-over-month-email-statistics/m-p/276078/highlight/false#M25152
            // TODO https://community.hubspot.com/t5/APIs-Integrations/Email-Performance-by-day/m-p/295107#M27656
            // case 'emails_events': // daily email stats as events
            //   return await this.request('email/public/v1/events', accessToken, 'events', {
            //     startTimestamp: dateRange.start.getTime(),
            //     endTimestamp: dateRange.end.getTime(),
            //     limit: 1000
            //   });
            case 'geo': // lifetime
                // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
                req = await this.provider.request('analytics/v2/reports/geolocation/total', account.token, 'analytics');
                res = req.data.breakdowns;
                report = res
                    .filter((datum) => datum.breakdown.length === 2) // enforce 2-letters form, weird geolocation #2869
                    .map((datum) => ({
                    date: today,
                    country: datum.breakdown,
                    geo_visits: datum.visits,
                    geo_visitors: datum.visitors,
                    geo_newVisitorSessionRate: datum.newVisitorSessionRate,
                }));
                return new DataResponse(report);
            case 'sources': // New Contacts By Source, Marketing Performance - Sessions (visits), Contacts and Customers, Contact Performance, Sessions By Source (visits)
                // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
                req = await this.provider.request('analytics/v2/reports/sources/daily', account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data;
                report = this.buildData(res);
                return new DataResponse(report);
            case 'landing_pages_dimensions':
                req = await this.provider.request('content/api/v2/pages', account.token, 'landing_pages_dimensions', Object.assign({ limit: 1000 }, config.page));
                res = req.data.objects;
                report = res
                    .filter((l) => l.landing_page)
                    .map((datum) => ({
                    landing_page: {
                        id: datum.analytics_page_id,
                        name: datum.name,
                        title: datum.html_title,
                        description: datum.meta_description,
                        author: datum.author,
                        author_name: datum.author_name,
                        image: datum.screenshot_preview_url,
                        absolute_url: datum.absolute_url,
                        live_domain: datum.live_domain,
                        publish_date: datum.publish_date > 0 ? new Date(datum.publish_date) : null,
                    },
                }));
                return new DataResponse(report, req.extras);
            case 'landing_pages': // Landing Page Performance
                req = await this.provider.request('analytics/v2/reports/landing-pages/total', account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data.breakdowns;
                report = res.map((datum) => {
                    datum.date = dateStart;
                    datum.landing_page_id = datum.breakdown;
                    delete datum.breakdown;
                    return datum;
                });
                return new DataResponse(report);
            case 'utm_campaign':
            case 'utm_source':
            case 'utm_medium':
            case 'utm_content':
            case 'utm_term':
                const type = config.type.split('_')[1];
                req = await this.provider.request(`analytics/v2/reports/utm-${type}s/total`, account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data.breakdowns;
                report = res.map((datum) => {
                    datum.date = dateStart;
                    datum[config.type] = datum.breakdown;
                    delete datum.breakdown;
                    return datum;
                });
                return new DataResponse(report);
            case 'forms':
                req = await this.provider.request('analytics/v2/reports/forms/total', account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data.breakdowns;
                // get form dimensions (can become dateRangeInv table if live request will make problems)
                const formsDimensionsMap = {};
                if (account.scopes.includes('forms') && // new scope "forms" added (2020-05-10). old users that not have this scope will get only form_id without dimensions
                    config.fields &&
                    (config.fields.includes('form_name') || config.fields.includes('form_type'))) {
                    // query form dimensions only if needed
                    const formsReq = await this.provider.request('forms/v2/forms', account.token, 'forms', { formTypes: 'ALL' });
                    const formsRes = formsReq.data;
                    formsRes.forEach(form => {
                        formsDimensionsMap[form.guid] = this.formDimensions(form);
                    });
                    // TODO after adding formTypes: 'ALL' - shouldn't get to this code
                    // not all forms are being retrieved from formsReq endpoint, ask individually. contact hubspot if this solution make problems
                    await Promise.all(res
                        .map((datum) => datum.breakdown)
                        .filter((f) => !formsDimensionsMap[f])
                        .map(async (f) => {
                        try {
                            const formReq = await this.provider.request(`forms/v2/forms/${f}`, account.token, 'form');
                            const formRes = formReq.data;
                            formsDimensionsMap[f] = this.formDimensions(formRes);
                        }
                        catch (e) {
                            // form not found
                            if (!(e.message.indexOf('No form found') > -1)) {
                                throw e;
                            }
                            console.log('form not found', e.message);
                        }
                    }));
                }
                report = res.map((datum) => {
                    datum.date = dateStart;
                    datum.form_id = datum.breakdown;
                    delete datum.breakdown;
                    delete datum.mappedBreakdown;
                    return Object.assign(Object.assign({}, datum), formsDimensionsMap[datum.form_id]);
                });
                return new DataResponse(report);
            case 'forms_daily':
                req = await this.provider.request('analytics/v2/reports/forms/summarize/daily', account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data;
                report = Object.entries(res).map(([date, datum]) => (Object.assign({ date }, datum[0])));
                return new DataResponse(report);
            case 'pages':
                req = await this.provider.request('analytics/v2/reports/pages/total', account.token, 'analytics', {
                    start,
                    end,
                });
                res = req.data.breakdowns;
                report = res.map((datum) => {
                    datum.date = dateStart;
                    datum.page_id = datum.breakdown;
                    datum.page_name = datum.meta;
                    delete datum.breakdown;
                    delete datum.meta;
                    return datum;
                });
                return new DataResponse(report);
            case 'contacts': // lifetime
                const owners = account.dealOwners || {};
                const contactPersona = account.contactPersona || {};
                customProperties = account.customproperties
                    ? account.customproperties[config.type].map((p) => p.name)
                    : [];
                properties = hubspot_config_1.HubSpotDefaultProperties[config.type];
                // getting "Request-URI Too Large" error, do not ask for custom properties for accounts that have a lot of them #3727
                const propertiesLength = properties.join(',').length;
                const customPropertiesLength = customProperties.join(',').length;
                if (customPropertiesLength + propertiesLength <= 15012) {
                    properties = hubspot_config_1.HubSpotDefaultProperties[config.type].concat(customProperties);
                }
                req = await this.provider.request('crm/v3/objects/contacts', account.token, 'contacts', {
                    properties: properties.join(','),
                    limit: 100,
                    after: config.page || 0,
                });
                const contacts = req.data.results;
                customPropertiesSet = new Set(customProperties);
                report = contacts
                    .map((c) => c.properties)
                    .map((datum, index) => {
                    const fixed = {};
                    const custom = {};
                    Object.keys(datum).forEach(key => {
                        fixed[key] = datum[key];
                        if (customPropertiesSet.has(key)) {
                            // collect custom properties
                            if (fixed[key]) {
                                custom[key] = fixed[key];
                            }
                            delete fixed[key];
                        }
                    });
                    fixed.date = fixed.createdate;
                    fixed.custom = JSON.stringify(custom);
                    fixed.company_hs_object_id = fixed.associatedcompanyid; // for join
                    if (fixed.total_revenue) {
                        fixed.total_revenue = Number(fixed.total_revenue);
                    }
                    // resolve ids
                    fixed.hubspot_owner = owners[fixed.hubspot_owner_id];
                    fixed.hs_persona = contactPersona[fixed.hs_persona];
                    delete contacts[index]; // clean memory
                    return fixed;
                });
                return new DataResponse(report, req.extras, account.timezone);
            case 'companies': // lifetime
                customProperties = account.customproperties
                    ? account.customproperties[config.type].map((p) => p.name)
                    : [];
                properties = hubspot_config_1.HubSpotDefaultProperties[config.type].concat(customProperties);
                req = await this.provider.request('crm/v3/objects/companies', account.token, 'companies', {
                    properties: properties,
                    limit: 100,
                    after: config.page || 0,
                });
                const companies = req.data.results;
                customPropertiesSet = new Set(customProperties);
                report = companies
                    .map((c) => c.properties)
                    .map((datum) => {
                    datum.date = datum.createdate;
                    datum.company_hs_object_id = datum.hs_object_id; // for join
                    datum.company_name = datum.name;
                    delete datum.hs_object_id;
                    delete datum.name;
                    datum.custom = this.collectCustomProperties(datum, customPropertiesSet);
                    return datum;
                });
                return new DataResponse(report, req.extras, account.timezone);
            case 'deals':
            case 'tickets':
                if (config.type === 'tickets' && !account.scopes.includes('tickets')) {
                    // new optional_scope 16/08/2020
                    return new DataResponse([]);
                }
                const dealOwners = account.dealOwners || {};
                const dealStages = account.dealStages || {};
                const ticketStages = account.ticketStages || {};
                customProperties = account.customproperties
                    ? account.customproperties[config.type].map((p) => p.name)
                    : [];
                properties = hubspot_config_1.HubSpotDefaultProperties[config.type].concat(customProperties);
                // make 2 reports with different queries - for created and modified reports. if modified failed at list we got the created
                body = this.creatBody(config, dateRange, properties);
                // https://developers.hubspot.com/docs/api/crm/search
                req = await this.provider.request(`crm/v3/objects/${config.type}/search`, account.token, config.type, {}, body, 'POST');
                if (Array.isArray(req.data)) {
                    // case of split date range
                    return req;
                }
                res = req.data.results;
                customPropertiesSet = new Set(customProperties);
                report = res.map((entity) => entity.properties);
                report.forEach((datum) => {
                    // fallback for createdate (hs_createdate is hubspot api-hidden field)
                    if (datum.createdate === '') {
                        datum.createdate = datum.hs_createdate;
                    }
                    delete datum.hs_createdate;
                    datum.date = datum.createdate;
                    datum[`${hubspot_config_1.HubspotPropertiesIdPref[config.type]}hs_object_id`] = datum.hs_object_id; // unique name for object id
                    for (const field of hubspot_config_1.HubspotRoundingFields) {
                        if (datum[field]) {
                            // Convert these fields to numbers
                            datum[field] = Number(datum.amount_in_home_currency);
                        }
                    }
                    // resolve ids
                    datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];
                    let pipelineId;
                    // operations on fields per report type
                    switch (config.type) {
                        case 'deals':
                            pipelineId = datum.pipeline;
                            if (pipelineId in dealStages) {
                                datum.pipeline = dealStages[pipelineId] ? dealStages[pipelineId].label : pipelineId;
                                datum.dealstage = dealStages[pipelineId]
                                    ? dealStages[pipelineId].stages[datum.dealstage]
                                    : datum.dealstage;
                            }
                            datum.hs_manual_forecast_category = datum.hs_manual_forecast_category
                                ? hubspot_config_1.HubSpotForecastCategory[datum.hs_manual_forecast_category]
                                : null;
                            datum.hs_is_closed = datum.hs_is_closed === 'true'; // make it boolean not string
                            delete datum.hs_object_id;
                            break;
                        case 'tickets':
                            pipelineId = datum.hs_pipeline;
                            if (pipelineId in ticketStages) {
                                datum.hs_pipeline = ticketStages[pipelineId].label;
                                datum.hs_pipeline_stage = ticketStages[pipelineId].stages[datum.hs_pipeline_stage];
                            }
                            delete datum.hs_object_id;
                            break;
                    }
                    datum.custom = this.collectCustomProperties(datum, customPropertiesSet);
                    return datum;
                });
                return new DataResponse(report, req.extras, account.timezone);
            case 'line_items':
                // TODO handling with line items custom properties
                properties = hubspot_config_1.HubSpotDefaultProperties[config.type];
                body = this.creatBody(config, dateRange, properties);
                req = await this.provider.request(`crm/v3/objects/${config.type}/search`, account.token, config.type, {}, body, 'POST');
                if (Array.isArray(req.data)) {
                    // case of split date range
                    return req;
                }
                res = req.data.results;
                const indexId = 'line_item_hs_object_id';
                report = res.map((entity) => entity.properties);
                report.forEach((datum) => {
                    datum[indexId] = datum.hs_object_id; // unique name for object id
                    delete datum.hs_object_id;
                    datum.date = datum.createdate;
                    return datum;
                });
                if (report.length) {
                    // figure out line item associated deal
                    const associationsReq = await this.provider.request('crm/v3/associations/line_items/deals/batch/read', account.token, 'associations', {}, {
                        inputs: report.map((datum) => ({ id: datum[indexId] })),
                    }, 'POST');
                    const associationsRes = associationsReq.data.results;
                    const associations = {};
                    associationsRes.forEach((datum) => {
                        associations[datum.from.id] = datum.to[0].id;
                    });
                    report.forEach((datum) => {
                        datum.deal_hs_object_id = associations[datum.line_item_hs_object_id];
                    });
                }
                return new DataResponse(report, req.extras, account.timezone);
            case 'posts': // TODO may need pagination
                if (account.scopes.includes('social')) {
                    // https://developers.hubspot.com/docs/methods/social_media/get_broadcasts
                    req = await this.provider.request('broadcast/v1/broadcasts', account.token, 'social');
                    res = req.data;
                    report = res.map((datum) => {
                        datum.form_id = datum.breakdown;
                        delete datum.breakdown;
                        delete datum.mappedBreakdown;
                        return {
                            date: new Date(datum.triggerAt),
                            createdAt: new Date(datum.createdAt),
                            post_id: datum.broadcastGuid,
                            text: datum.messageText,
                            image: datum.content.photoUrl || datum.content.imageUrl,
                            url: datum.messageUrl,
                            status: datum.status,
                            channel: datum.channelKey.split(':')[0],
                            clicks: datum.clicks, // for other social media metrics, submitted: https://community.hubspot.com/t5/APIs-Integrations/Social-media-reports-via-API/m-p/347026#M34039
                        };
                    });
                    return new DataResponse(report);
                }
                else {
                    return new DataResponse([]);
                }
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: HubspotAccount) {
    // TODO
    /*
            const tasks = super.queries(account);
        ['deals', 'tickets', 'line_items'].forEach(type => {
            tasks[type] = [
                { [this.mainKey]: account.id, filter: 'created' },
                { [this.mainKey]: account.id, filter: 'modified' },
            ];
        });
        return tasks;
    */
    return [];
  }
}
