import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {GoogleAccount} from '../../../google.account';
import {GoogleAuth} from '../../../auth/google.auth';
import {flatArrayList} from '@pma-functions/shared/src/generator/generator';
import {GoogleSearchConsoleAggregationTypes, GoogleSearchConsoleSearchTypes} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import * as httpErrors from 'http-errors';
import {verifySite} from './utils';

const iso = require('iso-3166-1');

export interface GoogleSearchConsoleInsightsReportDataConfig extends ReportDataConfig {
  siteUrl: string;
  aggregationType: string;
  searchType: string;
  page?: number;
}

export interface GoogleSearchConsoleInsightsReportQuery {
  startDate: string;
  endDate: string;
  dimensions: string[];
  aggregationType: string;
  type: string; // searchType
  startRow: number;
  rowLimit: number;
  dataState: 'all';
}

const GoogleSearchConsoleInsightsReportDimensions = ['date', 'query', 'page', 'country', 'device', 'search_appearance'];

export class GoogleSearchConsoleInsightsReport extends ConnectorReport<
  GoogleAccount,
  GoogleSearchConsoleInsightsReportDataConfig
> {
  type = 'insights';

  queriesGroupKeys = ['siteUrl'];

  async report(account: GoogleAccount, dateRange: DateRange, config: GoogleSearchConsoleInsightsReportDataConfig) {
    const client = GoogleAuth.getClient(account);

    verifySite(account, config);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    if (
      config.aggregationType === 'BY_PROPERTY' &&
      (config.searchType === 'DISCOVER' || config.searchType === 'GOOGLE_NEWS')
    ) {
      throw new httpErrors.BadRequest(
        `${config.searchType} search type cannot be requested along with Site Impression as report settings table`
      );
    }

    const fields = config.fields ?? ['date']; // use default config.fields value for tests that don't pass config
    const dimensions = subsetFields(GoogleSearchConsoleInsightsReportDimensions, fields);
    if (
      config.aggregationType === 'BY_PROPERTY' &&
      (dimensions.includes('page') || dimensions.includes('search_appearance'))
    ) {
      throw new httpErrors.BadRequest(
        'Selected Dimension can only be requested with URL Impression tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/pma-error-selected-dimensions-can-only-be-requested-with-url-impression'
      ); // #2802
    }

    const query = await client.searchAnalyticsQuery(config.siteUrl, {
      startDate: start,
      endDate: end,
      dimensions: dimensions.map(d => d.toUpperCase()),
      aggregationType: config.aggregationType,
      type: config.searchType,
      startRow: config.page || 0,
      rowLimit: 25000,
      dataState: 'all',
    });

    const report = query.map(datum => {
      if (datum.keys) {
        // build datum dimensions values
        datum.keys.forEach((key: string, index: number) => {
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

    return report;
  }

  queries(account: GoogleAccount) {
    return [];
  }

  reportQueries(account: GoogleAccount) {
    const sites = account.searchConsoleSites ?? [];
    return flatArrayList(
      Object.values(GoogleSearchConsoleAggregationTypes).map(aggregationType =>
        Object.values(GoogleSearchConsoleSearchTypes).map(searchType =>
          sites.map(s => ({
            siteUrl: s,
            aggregationType,
            searchType,
          }))
        )
      ),
      Infinity
    );
  }
}
