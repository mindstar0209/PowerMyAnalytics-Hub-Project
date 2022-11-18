import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {ConfigItem} from '../../../../shared/types/connector';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {BadRequestError, CodedError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {accountsService} from '../../services';
import {
  GoogleSearchConsoleAggregationTypes,
  GoogleSearchConsoleDimensions,
  GoogleSearchConsoleSearchTypes,
} from './google.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {flatArrayList} from '../../utils/flat-array/flat-array';
import {toShortISO} from '../../../../shared/utils/date/date';

const iso = require('iso-3166-1');

export type GoogleSearchConsoleType = 'insights' | 'sitemaps';

const GoogleSearchConsoleCommonTypes: GoogleSearchConsoleType[] = ['sitemaps'];
const GoogleSearchConsoleInsightsTypes: GoogleSearchConsoleType[] = ['insights'];

export interface GoogleSearchConsoleReportDataConfig extends ReportDataConfig {
  type: GoogleSearchConsoleType;
  siteUrl: string;
  aggregationType?: string;
  searchType?: string;
  page?: number;
}

export class GoogleSearchConsoleConnector extends DataConnector<
  GoogleAccount,
  GoogleOAuthProvider,
  GoogleSearchConsoleReportDataConfig
> {
  title = 'Google Search Console';
  wwwConnectorId = 'google-search-console';

  logoName = 'google/google_searchconsole';

  configMainKey = 'siteUrl';
  queriesGroupKeys = ['siteUrl'];

  lifetimeReporting: any = {
    sitemaps: ['date', ['path', 'siteUrl']],
  };

  dontFetch = new Set<GoogleSearchConsoleType>(GoogleSearchConsoleInsightsTypes);

  dataStudioConfig = {
    sourceNames: ['GOOGLE_SEARCH_CONSOLE'],
    appsScriptId: '1-rl6LwV1kUP__eL_h2-nVu7afshy6Aj23IFzkrBFOLGY1XxoUQNMudav',
    deploymentId: 'AKfycbybLUkmAQ2VmP1CsiDQjJ_QM7qo0hyJbdD2iICqS--V3w-u_cmPV5pmOizoStWGek8',
    templateId: '27ce8dd3-4720-458d-b4a4-b72d27359d4a',
  };

  reportTypes: GoogleSearchConsoleType[] = GoogleSearchConsoleCommonTypes.concat(GoogleSearchConsoleInsightsTypes);

  constructor() {
    super('google_searchconsole', new GoogleOAuthProvider());
  }

  async request(path: string, token: Token, body: any = null, method = 'GET'): Promise<DataResponse> {
    const url = this.provider.config.api.searchConsole + path;

    const headers = {authorization: 'Bearer ' + token.access_token};

    console.info('Requesting Google Search Console', {url, token: token.access_token, body, method});

    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url, {headers});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            ...headers,
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify(body),
          method,
        });
        break;
      default:
        throw new Error('Must supply type');
    }

    const json = await res.json();

    if ('error' in json) {
      console.log('Errored in', url);
      console.error(json.error);
      throw new CodedError(json.error.code, json.error.message);
    }

    // pagination
    const extras = [];
    if (body && json.rows && json.rows.length === body.rowLimit) {
      console.log('In pagination');
      extras.push(new PaginationComplexResponse(body.startRow + body.rowLimit));
    }
    return new DataResponse(json, extras);
  }

  async accounts(token: Token): Promise<string[]> {
    const accounts = (await this.request('sites', token)).data;

    if (accounts.siteEntry) {
      return accounts.siteEntry.map((a: any) => a.siteUrl.replace(/\/$/g, '')); // remove '/' from the end of the siteUrl if exist
    } else {
      return [];
    }
  }

  getConfigName(account: GoogleAccount, config: any) {
    return config[this.configMainKey];
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    const accounts = await this.accounts(account.token);
    await accountsService.update(this.provider.id(account), {searchConsoleSites: accounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Sites',
        helpText: 'Select the site you want to report on',
        options: accounts.map(a => ({label: a, value: a})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'aggregationType',
        displayName: 'Tables',
        helpText: 'Select the table you want to report on',
        options: Object.entries(GoogleSearchConsoleAggregationTypes).map(([key, value]) => ({label: key, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'searchType',
        displayName: 'Property Parameter',
        helpText: 'Select the property parameter you want to report on',
        options: Object.entries(GoogleSearchConsoleSearchTypes).map(([key, value]) => ({label: key, value})),
      },
    ];
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleSearchConsoleReportDataConfig
  ): Promise<DataResponse> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    if (!account.searchConsoleSites) {
      throw new BadRequestError('Account has no Google Search Console Sites');
    }

    const site = account.searchConsoleSites.find(a => a === config.siteUrl);
    if (!site) {
      throw new BadRequestError('Site not found');
    }

    let req: any, report: any[], res: any;
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'insights':
        if (
          config.aggregationType === 'BY_PROPERTY' &&
          (config.searchType === 'DISCOVER' || config.searchType === 'GOOGLE_NEWS')
        ) {
          throw new BadRequestError(
            `${config.searchType} search type cannot be requested along with Site Impression as report settings table`
          );
        }

        const dimensions = subsetFields(GoogleSearchConsoleDimensions, config.fields);
        if (
          config.aggregationType === 'BY_PROPERTY' &&
          (dimensions.includes('page') || dimensions.includes('search_appearance'))
        ) {
          throw new BadRequestError(
            'Selected Dimension can only be requested with URL Impression tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/pma-error-selected-dimensions-can-only-be-requested-with-url-impression'
          ); // #2802
        }

        req = await this.request(
          `sites/${encodeURIComponent(config.siteUrl)}/searchAnalytics/query`,
          account.token,
          {
            startDate: start,
            endDate: end,
            dimensions: dimensions.map(d => d.toUpperCase()),
            aggregationType: config.aggregationType,
            type: config.searchType,
            startRow: config.page || 0,
            rowLimit: 25000,
            dataState: 'all',
          },
          'POST'
        );
        res = req.data.rows || [];

        report = res.map((datum: any) => {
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

        return new DataResponse(report, req.extras);
      case 'sitemaps':
        // https://developers.google.com/webmaster-tools/v1/sitemaps#resource
        req = await this.request(`sites/${encodeURIComponent(config.siteUrl)}/sitemaps`, account.token);
        res = req.data.sitemap || [];

        report = res.map((datum: any) => {
          datum.date = new Date();

          datum.submitted = datum.indexed = 0;
          datum.contents.forEach((c: any) => {
            // build metrics for each content type
            ['submitted', 'indexed'].forEach(metric => {
              datum[`${metric}_${c.type}`] = c[metric];
              datum[metric] += Number(c[metric]);
            });
          });
          delete datum.contents;

          return datum;
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.searchConsoleSites || [];

    const configs = accounts.map(a => ({siteUrl: a}));

    const insightsConfigs = flatArrayList(
      Object.values(GoogleSearchConsoleAggregationTypes).map(aggregationType =>
        Object.values(GoogleSearchConsoleSearchTypes).map(searchType =>
          accounts.map(a => ({siteUrl: a, aggregationType, searchType}))
        )
      ),
      Infinity
    );

    const tasks: Dictionary<Omit<GoogleSearchConsoleReportDataConfig, keyof ReportDataConfig>[]> = {};
    GoogleSearchConsoleCommonTypes.forEach(t => (tasks[t] = configs));
    GoogleSearchConsoleInsightsTypes.forEach(t => (tasks[t] = insightsConfigs));

    return tasks;
  }
}
