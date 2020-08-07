import {DataConnector, ReportDataConfig} from '../base/base.connector';
import fetch from 'node-fetch';
import {AccountsService} from '../../services/accounts.service';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import * as url from 'url';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AsyncComplexResponse, AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {YahooAccount, YahooOAuthProvider} from './yahoo.oauth';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {yahooReportTypeName, yahooReportTypes, yahooReportTypesRequiredFields} from './yahoo.config';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {TryAgainSoonResetAuxiliaryError} from '../../utils/errors/errors';

type YahooType =
  'performance'
  | 'carousel_ad_engagement'
  | 'site_performance'
  | 'audience_segment'
  | 'keyword_performance'
  | 'search_performance'
  | 'conversions'
  | 'domain_performance';

export interface YahooGeminiReportDataConfig extends ReportDataConfig {
  type: YahooType;
  account_id: string | string[];
}

export interface YahooGeminiSubAccount {
  advertiserName: string;
  billingCountry: string;
  bookingCountry: string;
  createdDate: number;
  currency: string;
  id: number;
  language: string;
  lastUpdateDate: number;
  status: string;
  timezone: string;
  type: string;
}

export class YahooGeminiConnector extends DataConnector<YahooAccount, YahooOAuthProvider, YahooGeminiReportDataConfig> {
  title = 'Verizon Media Native Ads';

  configMainKey = 'account_id';
  dateColumn = 'Day';

  isCurrencySupported = true;

  tablesPriority = ['performance'];
  reportTypes: YahooType[] = ['performance', 'carousel_ad_engagement', 'site_performance', 'audience_segment', 'keyword_performance', 'search_performance', 'conversions', 'domain_performance'];

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['Campaign_Name'],
    adContent: ['Ad_Group_Name'],
    keyword: ['Keyword_Value'],
    adMatchedQuery: ['Search_Term'],
    adDestinationUrl: ['Destination_URL'],
    adCost: ['Spend'],
    adClicks: ['Clicks'],
    impressions: ['Impressions']
  };

  dataStudioConfig = {
    appsScriptId: '1mb6p3lggFQJObrhEYlomdvH57_G-azdRgoA3asDhd6yVZ_juDKqtF3xw',
    deploymentId: 'AKfycbw_vzbI97mAIeV8IRFgndJu1nZzl3eka9fAKXM76IITX9sm5ma8VJs',
    templateId: '0547a801-0a06-433d-aaff-c55f15150413'
  };

  constructor() {
    super('yahoo_gemini', new YahooOAuthProvider());
  }

  async advertisers(token: Token): Promise<YahooGeminiSubAccount[]> {
    const advertisers = await this.provider.request('/v3/rest/advertiser/', token, 'advertisers', 'GET');
    return advertisers.response;
  }

  private adAccountName(adAccount: YahooGeminiSubAccount) {
    return adAccount.advertiserName + ' (' + adAccount.id + ')'
  }

  getConfigName(account: YahooAccount, config: any) {
    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === Number(config[this.configMainKey]));
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: YahooAccount): Promise<ConfigItem[]> {
    const accounts = await this.advertisers(account.token);
    const activeAccounts = accounts.filter(a => a.status === 'ACTIVE');

    await AccountsService.update(this.provider.id(account), {advertisers: activeAccounts});

    return [{
      type: 'SELECT_SINGLE',
      name: 'account_id',
      displayName: 'Advertiser',
      helpText: 'Select the advertiser you want to report on',
      options: activeAccounts.map(a => ({label: this.adAccountName(a), value: String(a.id)}))
    }]
  }

  buildData(content: any, dateRange: DateRange) {
    const fields = content.fields.map((f: any) => f.fieldName);

    const report = content.rows.map((row: any) => {
      const data: any = {};
      row.forEach((datum: any, index: string | number) => data[fields[index]] = datum);
      return data;
    });

    // if need to calculate utm
    const dUrlPath = fields.find((e: string) => e === 'Destination_URL' || e === 'Ad_Landing_URL' || e === 'Landing_URL');
    if (dUrlPath) {
      report.forEach((datum: any) => {
        const destination_url = datum[dUrlPath];
        const utm: any = {};
        // destination_url not always contains utm data. utm_source is required
        if (destination_url && destination_url.indexOf('utm') > -1) {
          const params = new url.URLSearchParams(url.parse(destination_url).query || undefined);
          utm.source = params.get('utm_source');
          utm.medium = params.get('utm_medium');
          utm.campaign = params.get('utm_campaign');
          utm.content = params.get('utm_content');
          utm.term = params.get('utm_term');
        }

        datum.utm = utm;
      });
    }

    // generate null rows for dates that not in the report
    const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
    const reportDates = new Set(report.map((datum: any) => datum.Day));

    dates.forEach(date => {
      if (!reportDates.has(date)) {
        report.push({Day: date})
      }
    });

    return report;
  }

  async asyncReportStatus(account: YahooAccount, dateRange: DateRange, config: any, reportInfo: { jobId: string, advertiserId: string }) {
    const res = await this.provider.request(`/v2/rest/reports/custom/${reportInfo.jobId}`, account.token, 'reportStatus', 'GET', null, {
      advertiserId: reportInfo.advertiserId
    });
    const reportStatus = res.response;

    if (reportStatus.status === 'completed') {
      return reportStatus;
    }
    if (reportStatus.status === 'submitted') {
      throw new TryAgainSoonResetAuxiliaryError(reportStatus.jobResponse);
    }
    if (reportStatus.status === 'failed') {
      throw new Error(reportStatus.jobResponse);
    }

    console.log('job status', reportStatus.status);
    return false;
  }

  async asyncReportData(account: YahooAccount, dateRange: DateRange, config: any, reportInfo: any, reportStatus: any) {
    const content = await fetch(reportStatus.jobResponse);
    console.info('done downloading');

    const report = await content.json();

    return new DataResponse(this.buildData(report, dateRange));
  }

  async reportData(account: YahooAccount, dateRange: DateRange, config: YahooGeminiReportDataConfig): Promise<AsyncDataResponse> {
    if (!(config.type in yahooReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    // support report of multiple advertisers_ids but queries sent only one
    if (!Array.isArray(config.account_id)) {
      config.account_id = [config.account_id];
    }

    // gemini fields replace '_' to space, for subsetFields
    let fields: string[] = [];
    if (config.fields) {
      fields = config.fields.map(f => f.replace(/_/g, ' '));
    }

    // report Maximum start time is 400 days from today ("Retention is set to 400 days for all the daily data")
    const earliest = new Date(Date.now() - 400 * dayTime);
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const jobs: { jobId: string, advertiserId: string }[] = [];

    // 1000 accounts per report
    await Promise.all(chunkArray(config.account_id, 1000).map(async reportEntitiesChunk => {
      const body = {
        'cube': yahooReportTypeName[config.type],
        'fields': subsetFields(yahooReportTypes[yahooReportTypeName[config.type]], fields, yahooReportTypesRequiredFields[yahooReportTypeName[config.type]]).map(f => {
          if (f.indexOf(' ') !== -1) {
            return {
              field: f,
              alias: f.replace(/ /g, '_')
            }
          } else {
            return {field: f}
          }
        }),
        'filters': [
          {
            'field': 'Advertiser ID',
            'operator': 'IN',
            'values': reportEntitiesChunk
          },
          {
            'field': 'Day',
            'operator': 'between',
            'from': start,
            'to': end
          }
        ]
      };

      const req = await this.provider.request('/v2/rest/reports/custom', account.token, 'report', 'POST', body, {reportFormat: 'json'});
      const job = req.response;

      // advertiserId must be the first in the chunk, for sending in asyncReportStatus
      jobs.push({jobId: job.jobId, advertiserId: reportEntitiesChunk[0]});
    }));

    return new DataResponse([], jobs.map(j => new AsyncComplexResponse(j)));
  }

  async queries(account: YahooAccount) {
    const advertisers = account.advertisers || [];

    const configs: any[] = advertisers.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<YahooGeminiReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(k => tasks[k] = configs);

    return tasks;
  }
}
