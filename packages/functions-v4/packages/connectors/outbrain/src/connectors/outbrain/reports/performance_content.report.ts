import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export class OutbrainPerformanceContentReport extends _baseReport {
  type = 'performance_content';
  params: any;
  endpoint: any;

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const client = OutbrainAuth.getClient(account);
    const performanceContent = await client.performanceContent(dateRange, config);

    this.buildConversionMetrics(performanceContent.data.results);

    const startDate = toShortISO(dateRange.start);

    const report = performanceContent.data.results
      .map((campaign: any) => {
        return {
          date: startDate,
          promoted_link: campaign.metadata,
          campaign_id: campaign.metadata.campaignId,
          ...campaign.metrics,
        };
        // return campaign.metrics.map((datum: any) => {
        //   return {
        //     date: startDate,
        //     promoted_link: datum.metadata,
        //     campaign_id: campaign.campaignId,
        //     ...datum.metrics,
        //   };
        // });
      })
      .reduce((a: any, b: any) => a.concat(b), []);

    return new DataResponse(report, performanceContent.extras);

    // TODO
    /*
            const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        const otherParams = {
            from: start,
            to: end,
            limit: 500,
            includeConversionDetails: true,
            conversionsByClickDate: Boolean(config.conversion_type),
            offset: config.page || 0,
        };
        let req, res, report;
        switch (config.type) {
            case 'campaigns':
                req = await this.provider.request(`marketers/${config.marketer_id}/campaigns`, account.token, 'campaigns', {
                    limit: 50,
                    offset: config.page || 0,
                });
                res = req.data;
                report = res.campaigns.map((datum) => {
                    const utm = {};
                    const destination_url = datum.suffixTrackingCode ? datum.suffixTrackingCode : null;
                    // destinationUrl not always contains utm data. utm_source is required
                    if (destination_url && destination_url.indexOf('utm_source') > -1) {
                        const params = new url.URLSearchParams(url.parse('https://powermyanalytics.com/?' + destination_url).query || undefined); // pma prefix is a hack because prefixTrackingCode is not working, full destination URLs are in the Promotion Link level.
                        utm.source = params.get('utm_source');
                        utm.medium = params.get('utm_medium');
                        utm.campaign = params.get('utm_campaign');
                        utm.content = params.get('utm_content');
                        utm.term = params.get('utm_term');
                    }
                    return {
                        campaign_id: datum.id,
                        campaign_name: datum.name,
                        created_at: datum.creationTime,
                        updated_at: datum.lastModified,
                        currency: datum.currency,
                        budget: datum.budget.amount,
                        content_type: datum.contentType,
                        status: datum.liveStatus.campaignOnAir,
                        objective: datum.objective,
                        cpc: datum.cpc,
                        startDate: datum.budget.startDate,
                        endDate: datum.budget.endDate,
                        budget_type: datum.budget.type,
                        destination_url,
                        utm,
                    };
                });
                return new DataResponse(report, req.extras);
            case 'performance':
            case 'performance_publishers':
            case 'performance_platforms':
            case 'performance_geo':
                let endpoint;
                switch (config.type) {
                    case 'performance':
                        endpoint = 'periodic';
                        otherParams.breakdown = 'daily';
                        break;
                    case 'performance_publishers':
                        endpoint = 'publishers';
                        break;
                    case 'performance_platforms':
                        endpoint = 'platforms';
                        break;
                    case 'performance_geo':
                        endpoint = 'geo';
                        otherParams.breakdown = 'region';
                }
                // because of rate limit, prevent live request for today and yesterday (break the report because of ~14 components)
                const diff = Boolean(moment(new Date()).diff(moment(new Date(dateRange.start)), 'hours') + 1 < 48);
                if (config.fields && config.type === 'performance' && diff) {
                    return new DataResponse([]);
                }
                req = await this.provider.request(`reports/marketers/${config.marketer_id}/campaigns/${endpoint}`, account.token, 'report', otherParams);
                res = req.data;
                // because of rate limit, if empty array result of 'performance' -> update DB with null rows
                if (!config.fields && config.type === 'performance' && res.campaignResults.length === 0) {
                    const dates = (0, split_date_range_1.splitDateRange)(dateRange, 1).map(d => d.start);
                    report = dates.map(date => ({ date }));
                    return new DataResponse(report, req.extras);
                }
                report = this.buildData(res.campaignResults, config.type, start);
                return new DataResponse(report, req.extras);
            case 'performance_content':
                req = await this.provider.request(`reports/marketers/${config.marketer_id}/content`, account.token, 'report_content', otherParams);
                res = req.data;
                report = this.buildData(res.results, config.type, start);
                return new DataResponse(report, req.extras);
            default:
                throw new Error('Must supply type');
        }

    */
    return new DataResponse([], []).tz(account.timezone);
  }

  // queries(account: OutbrainAccount) {
  //   // TODO
  //   /*
  //           const marketers = account.marketers || [];
  //       const configs = marketers.map(a => ({ marketer_id: a.id }));
  //       const performanceConfigs = marketers.map(a => ({ marketer_id: a.id, conversion_type: '' }));
  //       const tasks = {};
  //       outbrainDimensionsTypes.forEach(t => (tasks[t] = configs));
  //       outbrainPerformanceTypes.forEach(t => (tasks[t] = performanceConfigs));
  //       return tasks;
  //
  //   */
  //   return [];
  // }
}
