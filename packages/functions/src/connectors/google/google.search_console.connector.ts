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
import {GoogleSearchConsoleAggregationTypes, GoogleSearchConsoleDimensions, GoogleSearchConsoleSearchTypes} from './google.config';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subsetFields} from '../../utils/subset-fields/subset-fields';

const iso = require('iso-3166-1');

export type GoogleSearchConsoleType =
  'insights';

export interface GoogleSearchConsoleReportDataConfig extends ReportDataConfig {
  type: GoogleSearchConsoleType;
  siteUrl: string;
  aggregationType: string;
  searchType: string;
  page?: number;
}

export class GoogleSearchConsoleConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GoogleSearchConsoleReportDataConfig> {
  title = 'Google Search Console';
  logoName = 'google/google_search_console';

  configMainKey = 'siteUrl';

  dontFetch = new Set<GoogleSearchConsoleType>(['insights']);

  dataStudioConfig = {
    appsScriptId: '1-rl6LwV1kUP__eL_h2-nVu7afshy6Aj23IFzkrBFOLGY1XxoUQNMudav',
    deploymentId: 'AKfycbybLUkmAQ2VmP1CsiDQjJ_QM7qo0hyJbdD2iICqS--V3w-u_cmPV5pmOizoStWGek8',
    templateId: '9e2de023-c6ea-4a83-91fe-59cc1022d3a6' // TODO
  };

  reportTypes: GoogleSearchConsoleType[] = ['insights'];

  constructor() {
    super('google_search_console', new GoogleOAuthProvider());
  }

  async request(path: string, token: Token, body: any = null, method = 'GET', other_params: any = {}): Promise<DataResponse> {
    const url = this.provider.config.api.searchConsole + path + '?' + new URLSearchParams(other_params);

    const headers = {'authorization': 'Bearer ' + token.access_token};

    console.info('Requesting Google Search Console', JSON.stringify({
      url,
      token: token.access_token,
      body,
      method
    }, null, 2));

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
            'accept': 'application/json',
          },
          body: JSON.stringify(body),
          method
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
      return accounts.siteEntry.map((a: any) => a.siteUrl.endsWith('/') ? a.siteUrl.substr(0, a.siteUrl.length - 1) : a.siteUrl); // remove '/' from the end of the siteUrl if exist
    } else {
      return [];
    }
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.searchConsoleSites || [];
    const adAccount = accounts.find(a => a === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return adAccount;
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    if (account.token.scope.indexOf('https://www.googleapis.com/auth/webmasters.readonly') === -1) {
      throw new BadRequestError('This Google account is missing Google Search Console permissions. Please go to https://hub.powermyanalytics.com/organizations/?provider=google and "Add Account" again.');
    }

    const accounts = await this.accounts(account.token);
    await accountsService.update(this.provider.id(account), {searchConsoleSites: accounts});

    return [{
      type: 'SELECT_MULTIPLE',
      name: this.configMainKey,
      displayName: 'Sites',
      helpText: 'Select the site you want to report on',
      options: accounts.map(a => ({label: a, value: a}))
    }, {
      type: 'SELECT_SINGLE',
      name: 'aggregationType',
      displayName: 'Tables',
      helpText: 'Select the table you want to report on',
      options: Object.entries(GoogleSearchConsoleAggregationTypes).map(([key, value]) => ({label: key, value}))
    }, {
      type: 'SELECT_SINGLE',
      name: 'searchType',
      displayName: 'Property Parameter',
      helpText: 'Select the property parameter you want to report on',
      options: Object.entries(GoogleSearchConsoleSearchTypes).map(([key, value]) => ({label: key, value}))
    }];
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: GoogleSearchConsoleReportDataConfig): Promise<DataResponse> {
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
        const dimensions = subsetFields(GoogleSearchConsoleDimensions, config.fields);
        if (dimensions.includes('page') && config.aggregationType === 'BY_PROPERTY') {
          throw new BadRequestError('Landing Page dimension cannot be requested along with Site Impression as report settings table');
        }

        req = await this.request(`sites/${encodeURIComponent(config.siteUrl)}/searchAnalytics/query`, account.token, {
          startDate: start,
          endDate: end,
          dimensions: dimensions.map(d => d.toUpperCase()),
          aggregationType: config.aggregationType,
          searchType: config.searchType,
          startRow: config.page || 0,
          rowLimit: 25000
        }, 'POST');
        res = req.data.rows || [];

        report = res.map((datum: any) => {
          if (datum.keys) { // build datum dimensions values
            datum.keys.forEach((key: string, index: number) => {
              datum[dimensions[index]] = key;
            });
            delete datum.keys;
          }

          if (!datum.date) { // case of total by date range
            datum.date = start;
          }

          return datum;
        });

        if (dimensions.includes('country')) { // convert country code iso 3166 1 alpha 3 to alpha-2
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
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.searchConsoleSites || [];

    let configs: Omit<GoogleSearchConsoleReportDataConfig, keyof ReportDataConfig>[] = [];
    Object.values(GoogleSearchConsoleAggregationTypes).forEach(aggregationType => {
      Object.values(GoogleSearchConsoleSearchTypes).forEach(searchType => {
        configs = configs.concat(accounts.map(a => ({siteUrl: a, aggregationType, searchType})));
      });
    });

    const tasks: Dictionary<Omit<GoogleSearchConsoleReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
