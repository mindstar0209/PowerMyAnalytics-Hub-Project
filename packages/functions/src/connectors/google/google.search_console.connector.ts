import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {BadRequestError, CodedError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Request} from 'express';
import {accountsService} from '../../services';
import {GoogleSearchConsoleAggregationTypes, GoogleSearchConsoleSearchTypes} from './google.config';

export type GoogleSearchConsoleType =
  'insights';

export interface GoogleSearchConsoleReportDataConfig extends ReportDataConfig {
  type: GoogleSearchConsoleType;
  siteUrl: string;
  aggregationType: string;
  searchType: string;
  page?: { startRow: number };
}

export class GoogleSearchConsoleConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider, GoogleSearchConsoleReportDataConfig> {
  title = 'Google Search Console';
  logoName = 'google/google_search_console';

  configMainKey = 'siteUrl';

  dataStudioConfig = {
    appsScriptId: '1r3ycZxBQ3wo1GB6rPWemVF8LTn1O6k9x3luCbLd2dFAOdZhEuLfmq_UA', // TODO
    deploymentId: 'AKfycbywotkjttFfGY5_pWS9gaEbSjdwTa_T9TGX5qyyqvC6GWvsjgMznnM_2xl67PejFvM', // TODO
    templateId: '9e2de023-c6ea-4a83-91fe-59cc1022d3a6' // TODO
  };

  reportTypes: GoogleSearchConsoleType[] = ['insights'];

  constructor() {
    super('google_search_console', new GoogleOAuthProvider());
  }

  // TODO remove "page" when aggregation type is site
  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      // const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log(config);
    }

    return schema;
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

    // TODO
    // pagination
    const extras = [];
    if (json.rows) {
      console.log('In pagination');
      extras.push(new PaginationComplexResponse({pageToken: json.nextPageToken}));
    }
    return new DataResponse(json, extras);
  }

  async accounts(token: Token): Promise<string[]> {
    const accounts = (await this.request('sites', token)).data;

    if (accounts.siteEntry) {
      return accounts.siteEntry.map((a: any) => a.siteUrl);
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

    // let req: any, report: any[], res: any, query;
    // const start = toShortISO(dateRange.start);
    // const end = toShortISO(dateRange.end);
    //
    // const reportQuery = (query: string) => {
    //   return this.request(`customers/${config.account_id}/googleAds:search`, account.token, {
    //     query, ...config.page,
    //     pageSize: 10000
    //   }, 'POST', {'login-customer-id': adsAccount.loginCustomerId});
    // };

    switch (config.type) {
      case 'insights':
        // query = `SELECT ${requestedFields.join(', ')} FROM ${requestedTable} WHERE segments.date BETWEEN '${start}' AND '${end}'`;
        // req = await reportQuery(query);
        // res = req.data.results || [];
        //
        // report = res.map((datum: any) => {
        //   if (datum.metrics && datum.metrics.costMicros) {
        //     datum.metrics.cost = datum.metrics.costMicros / 1000000;
        //     delete datum.metrics.costMicros;
        //   }
        //
        //   const d = (datum.segments ? (datum.segments.date ? datum.segments.date : start) : start);
        //   const fixed: any = {
        //     ...datum.segments,
        //     date: d,
        //     month: toShortISO(d, 'month').replace('-', ''),
        //     ad_id: datum.adGroupAd ? datum.adGroupAd.ad.id : null,
        //     campaign_id: datum.campaign ? datum.campaign.id : null,
        //     ad_group_id: datum.adGroup ? datum.adGroup.id : null,
        //   };
        //   return {...fixed};
        // });
        //
        // return new DataResponse(report, req.extras);
        return new DataResponse([]);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.searchConsoleSites || [];

    //({siteUrl: a})
    let configs: any[] = [];
    Object.values(GoogleSearchConsoleAggregationTypes).forEach(aggregationType => {
      Object.values(GoogleSearchConsoleSearchTypes).forEach(searchType => {
        configs = configs.concat(accounts.map(a => ({siteUrl: a, aggregationType, searchType})))
      })
    });

    const tasks: Dictionary<Omit<GoogleSearchConsoleReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
