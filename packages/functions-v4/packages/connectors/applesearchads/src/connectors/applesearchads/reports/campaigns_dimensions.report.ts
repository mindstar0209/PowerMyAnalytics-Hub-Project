import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

export type AppleSearchAdsCampaignsDimensionsReportConfig = ReportDataConfig;

export class AppleSearchAdsCampaignsDimensionsReport extends DateInvariantConnectorReport<
  AppleSearchAdsAccount,
  AppleSearchAdsCampaignsDimensionsReportConfig
> {
  type = 'campaigns_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(
    account: AppleSearchAdsAccount,
    dateRange: DateRange,
    config: AppleSearchAdsCampaignsDimensionsReportConfig
  ) {
    // const client = AppleSearchAdsAuth.getClient(account);

    // TODO
    /*
            if (config.fields) {
            return new DataResponse([]);
        }
        let req, res;
        let body = {
            pagination: {
                limit: 1000,
                offset: config.page || 0,
            },
        };
        const orgId = account.id;
        switch (config.type) {
            case 'campaigns_dimensions':
                req = await this.provider.request('campaigns/find', account.token, {}, orgId, 'POST', body);
                res = req.data;
                return new DataResponse(res, req.extras);
            case 'adgroups_dimensions':
                req = await this.provider.request('adgroups/find', account.token, {}, orgId, 'POST', body);
                res = req.data;
                return new DataResponse(res, req.extras);
            case 'ads_dimensions':
                req = await this.provider.request('ads/find', account.token, {}, orgId, 'POST', body);
                res = req.data;
                return new DataResponse(res, req.extras);
            case 'campaigns':
            case 'adgroups':
            case 'ads':
                const selector = Object.assign(Object.assign({}, body), { orderBy: [{ field: 'impressions', sortOrder: 'ASCENDING' }] });
                body = {
                    selector,
                    startTime: (0, date_1.toShortISO)(dateRange.start),
                    endTime: (0, date_1.toShortISO)(dateRange.end),
                    granularity: 'DAILY',
                };
                const path = config.type === 'campaigns' ? 'reports/campaigns' : `reports/campaigns/${config.campaignId}/${config.type}`;
                req = await this.provider.request(path, account.token, {}, orgId, 'POST', body);
                res = req.data.reportingDataResponse.row;
                return new DataResponse(res, req.extras);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: AppleSearchAdsAccount) {
    // TODO
    /*
            var _a;
        const campaigns = (_a = account.campaigns) !== null && _a !== void 0 ? _a : [];
        const queries = {
            campaigns_dimensions: [{ [this.mainKey]: account.id }],
            adgroups_dimensions: [{ [this.mainKey]: account.id }],
            ads_dimensions: [{ [this.mainKey]: account.id }],
            campaigns: [{ [this.mainKey]: account.id }],
            adgroups: campaigns.map(c => ({ campaign_id: c.id })),
            ads: campaigns.map(c => ({ campaign_id: c.id })),
        };
        return queries;
    */
    return [];
  }
}
