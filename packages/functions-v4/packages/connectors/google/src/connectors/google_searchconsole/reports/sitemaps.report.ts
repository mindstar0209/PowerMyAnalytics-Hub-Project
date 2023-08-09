import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {GoogleAccount} from '../../../google.account';
import {GoogleAuth} from '../../../auth/google.auth';

export type GoogleSearchConsoleSitemapsReportConfig = ReportDataConfig;

export class GoogleSearchConsoleSitemapsReport extends LifetimeConnectorReport<
  GoogleAccount,
  GoogleSearchConsoleSitemapsReportConfig
> {
  type = 'sitemaps';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['path', 'siteUrl'];

  async report(account: GoogleAccount, dateRange: DateRange, config: GoogleSearchConsoleSitemapsReportConfig) {
    // const client = GoogleAuth.getClient(account);

    // TODO
    /*
            this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);
        if (!account.searchConsoleSites) {
            throw new BadRequestError('Account has no Google Search Console Sites');
        }
        const site = account.searchConsoleSites.find(a => a === config.siteUrl);
        if (!site) {
            throw new BadRequestError('Site not found');
        }
        let req, report, res;
        const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        switch (config.type) {
            case 'insights':
                if (config.aggregationType === 'BY_PROPERTY' &&
                    (config.searchType === 'DISCOVER' || config.searchType === 'GOOGLE_NEWS')) {
                    throw new BadRequestError(`${config.searchType} search type cannot be requested along with Site Impression as report settings table`);
                }
                const dimensions = (0, subset_fields_1.subsetFields)(google_config_1.GoogleSearchConsoleDimensions, config.fields);
                if (config.aggregationType === 'BY_PROPERTY' &&
                    (dimensions.includes('page') || dimensions.includes('search_appearance'))) {
                    throw new BadRequestError('Selected Dimension can only be requested with URL Impression tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/pma-error-selected-dimensions-can-only-be-requested-with-url-impression'); // #2802
                }
                req = await this.request(`sites/${encodeURIComponent(config.siteUrl)}/searchAnalytics/query`, account.token, {
                    startDate: start,
                    endDate: end,
                    dimensions: dimensions.map(d => d.toUpperCase()),
                    aggregationType: config.aggregationType,
                    type: config.searchType,
                    startRow: config.page || 0,
                    rowLimit: 25000,
                    dataState: 'all',
                }, 'POST');
                res = req.data.rows || [];
                report = res.map((datum) => {
                    if (datum.keys) {
                        // build datum dimensions values
                        datum.keys.forEach((key, index) => {
                            datum[dimensions[index]] = key;
                        });
                        delete datum.keys;
                    }
                    if (!datum.date) {
                        // case of total by date range
                        datum.date = start;
                    }
                    return datum;
                });
                if (dimensions.includes('country')) {
                    // convert country code iso 3166 1 alpha 3 to alpha-2
                    report.forEach(datum => {
                        datum.country_code_alpha_3 = datum.country;
                        // For this we cannot figure out the country name (google connector too) - The following alpha-3 codes can be user-assigned: AAA to AAZ, QMA to QZZ, XAA to XZZ, and ZZA to ZZZ
                        const country = iso.whereAlpha3(datum.country);
                        if (country) {
                            datum.country = country.country;
                            datum.country_code = country.alpha2;
                        }
                    });
                }
                return new DataResponse(report, req.extras);
            case 'sitemaps':
                // https://developers.google.com/webmaster-tools/v1/sitemaps#resource
                req = await this.request(`sites/${encodeURIComponent(config.siteUrl)}/sitemaps`, account.token);
                res = req.data.sitemap || [];
                report = res.map((datum) => {
                    var _a;
                    datum.date = new Date();
                    datum.submitted = 0;
                    ((_a = datum.contents) !== null && _a !== void 0 ? _a : []).forEach((c) => {
                        // build metrics for each content type
                        datum[`submitted_${c.type}`] = Number(c.submitted);
                        datum.submitted += Number(c.submitted);
                    });
                    delete datum.contents;
                    return datum;
                });
                return new DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: GoogleAccount) {
    // TODO
    /*
            const accounts = account.searchConsoleSites || [];
        const configs = accounts.map(a => ({ siteUrl: a }));
        const insightsConfigs = (0, flat_array_1.flatArrayList)(Object.values(google_config_1.GoogleSearchConsoleAggregationTypes).map(aggregationType => Object.values(google_config_1.GoogleSearchConsoleSearchTypes).map(searchType => accounts.map(a => ({ siteUrl: a, aggregationType, searchType })))), Infinity);
        const tasks = {};
        GoogleSearchConsoleCommonTypes.forEach(t => (tasks[t] = configs));
        GoogleSearchConsoleInsightsTypes.forEach(t => (tasks[t] = insightsConfigs));
        return tasks;
    */
    return [];
  }
}
