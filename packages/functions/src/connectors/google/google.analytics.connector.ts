import {GoogleAPIClient} from './google.helper';
import {
  GoogleAnalyticsFields,
  GoogleAnalyticsMCFFields,
  GoogleAnalyticsRateMetrics,
  googleAuthenticationConfig,
} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {accountsService} from '../../services';
import {Request} from 'express';

export type GoogleAnalyticsType = 'insights' | 'mcf';

export interface GoogleAnalyticsReportDataConfig extends ReportDataConfig {
  type: GoogleAnalyticsType;
  view_id: string;
}

export interface GoogleAnalyticsAccounts {
  id: string;
  name: string;
  webProperties: GoogleAnalyticsProperties[];
}

export interface GoogleAnalyticsProperties {
  id: string;
  name: string;
  profiles: GoogleAnalyticsViews[];
}

export interface GoogleAnalyticsViews {
  id: string;
  name: string;
}

export class GoogleAnalyticsConnector extends DataConnector<
  GoogleAccount,
  GoogleOAuthProvider,
  GoogleAnalyticsReportDataConfig
> {
  title = 'Google Analytics';
  logoName = 'google/google_analytics';

  configMainKey = 'view_id';
  isCurrencySupported = true;
  isBucketsSupported = true;

  dontFetch = new Set<GoogleAnalyticsType>(['insights', 'mcf']);

  dateRangeSensitive = {
    insights: Infinity,
    mcf: Infinity,
  };

  tablesPriority = ['insights'];

  dataStudioConfig = {
    appsScriptId: '1_1-kjpMoB6oI1ae1bR16SJZEWbaOnoGzhq3ryDVd7D8hc4_jD2_RQ3FO',
    deploymentId: 'AKfycbwebD-1vWo8s3Ybj1iHq5CkEiIc1myd9VZQ2rU3YeGOrZjKgE9MAzmhArdNU5UlkGQ',
    templateId: '8541b5e8-6aec-4943-a9a2-af550e2424ce',
  };

  reportTypes: GoogleAnalyticsType[] = ['insights', 'mcf'];

  constructor() {
    super('google_analytics', new GoogleOAuthProvider());
    this.init();
  }

  async accounts(token: Token): Promise<GoogleAnalyticsViews[]> {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.main);
    let data: {items: GoogleAnalyticsAccounts[]};
    try {
      data = await client.request('management/accountSummaries', token);
    } catch (e) {
      if (e.message.indexOf('User does not have any Google Analytics account.') !== -1) {
        return [];
      } else {
        throw e;
      }
    }

    return data.items
      .map(account => {
        return account.webProperties
          .map(property => {
            return property.profiles.map(view => {
              return {
                id: view.id,
                name: `${account.name} -> ${property.name} -> ${view.name}`,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);
      })
      .reduce((a: any, b: any) => a.concat(b), []);
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.analyticsAccounts || [];
    const analyticsAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!analyticsAccount) {
      return super.getConfigName(account, config);
    }

    return this.accountName(analyticsAccount);
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    const accounts = await this.accounts(account.token);
    if (accounts.length > 0) {
      await accountsService.update(this.provider.id(account), {analyticsAccounts: accounts});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Account',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: this.accountName(a), value: a.id})),
      },
    ];
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    // creating the Custom DimensionXX fields
    for (let i = 1; i < 100; i++) {
      schema.push({
        name: `dimension${i}`,
        tables: ['insights'],
        requestColumn: `dimension${i}`,
        label: `Custom Dimension ${i}`,
        description: `The value of the requested custom dimension in the index ${i}`,
        dataType: 'STRING',
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'TEXT',
        },
      });
    }

    // creating the Custom MetricXX fields
    for (let i = 1; i < 100; i++) {
      schema.push({
        name: `metric${i}`,
        tables: ['insights'],
        requestColumn: `metric${i}`,
        label: `Custom Metric ${i}`,
        description: `The value of the requested custom metric in the index ${i}`,
        dataType: 'NUMBER',
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'NUMBER',
        },
      });
    }

    return schema;
  }

  // input: conversionPathValue: [{ interactionType: 'CLICK', nodeValue: 'Paid Search' }, { nodeValue: 'Direct' }, { nodeValue: 'Direct' }]
  // output: Paid Search x 1 >> Direct x 2
  pathCounter(conversionPathValue: any) {
    const nodeValue: string[] = conversionPathValue.map((node: any) => node.nodeValue);
    const path: string[] = [];
    let count = 1;

    for (let i = 0; i < nodeValue.length; i++) {
      if (nodeValue[i] === nodeValue[i + 1]) {
        count++;
      } else {
        const value = count === 1 ? `${nodeValue[i]}` : `${nodeValue[i]} x ${count}`;
        path.push(value);
        count = 1;
      }
    }
    return path.join(' >> ');
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleAnalyticsReportDataConfig
  ): Promise<DataResponse> {
    if (!account.analyticsAccounts) {
      throw new BadRequestError('Account has no Google Analytics accounts. Please reconnect. | ');
    }

    const analyticsAccount = account.analyticsAccounts.find(a => a.id === config.view_id);
    if (!analyticsAccount) {
      throw new BadRequestError('Account not found');
    }

    let res: any, report: any[];
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'insights': // live only
        const requestDimensions = subsetFields(GoogleAnalyticsFields['dimensions'], config.fields);
        const requestMetrics = subsetFields(GoogleAnalyticsFields['metrics'], config.fields);
        const rateMetrics = subsetFields(GoogleAnalyticsRateMetrics, config.fields);
        const datesDimensions = subsetFields(GoogleAnalyticsFields['datesDimensions'], config.fields);

        const query = {
          reportRequests: [
            {
              viewId: `${config.view_id}`,
              pageSize: 100000,
              dateRanges: [{startDate: `${start}`, endDate: `${end}`}],
              dimensions: requestDimensions.map((d: string) => ({name: 'ga:' + d})),
              metrics: requestMetrics.concat(rateMetrics).map((m: string) => ({expression: 'ga:' + m})),
            },
          ],
        };

        const client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.report);
        res = await client.request('reports:batchGet', account.token, query, 'POST');

        // Figure out response dimensions and metrics
        const responseFields = res.reports[0].columnHeader;
        const responseDimensions = responseFields.dimensions
          ? responseFields.dimensions.map((d: string) => d.substr(3))
          : [];
        const responseMetrics = responseFields.metricHeader.metricHeaderEntries.map((m: any) => m.name.substr(3));

        const responseData = res.reports
          .map((r: any) => {
            const rows = r.data.rows || [];
            const isContainsSampledData = r.data.samplesReadCounts || r.data.samplingSpaceSize ? 1 : 0;

            return rows.map((row: any) => ({...row, isContainsSampledData}));
          })
          .reduce((a: any, b: any) => a.concat(b), []);

        report = responseData.map((datum: any) => {
          const fixed: Dictionary = {};
          responseDimensions.forEach((d: any, i: any) => (fixed[d] = datum.dimensions[i]));
          responseMetrics.forEach((m: any, i: any) => (fixed[m] = datum.metrics[0].values[i]));

          datesDimensions.map(d => {
            fixed[d] = client.dateFormatting(fixed[d]);
          });
          fixed.date = fixed.date ? fixed.date : start;

          rateMetrics.forEach(m => {
            if (m in fixed) {
              fixed[m] /= 100;
            }
          });

          fixed.isContainsSampledData = datum.isContainsSampledData;
          return fixed;
        });

        return new DataResponse(report);
      case 'mcf': // live only, multi_channel_funnels
        const requestMCFDimensions = subsetFields(GoogleAnalyticsMCFFields['dimensions'], config.fields); // maximum of 7 dimensions for any query
        const requestMCFMetrics = subsetFields(GoogleAnalyticsMCFFields['metrics'], config.fields, [
          'totalConversions',
        ]); // maximum of 10 metrics for any query

        const queryParameters: Dictionary<string> = {
          ids: `ga:${config.view_id}`,
          'max-results': '10000',
          'start-date': `${start}`,
          'end-date': `${end}`,
          dimensions: requestMCFDimensions.map((d: string) => 'mcf:' + d).join(),
          metrics: requestMCFMetrics.map((m: string) => 'mcf:' + m).join(),
        };

        const clientMCF = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.multiChannelFunnels);
        // https://developers.google.com/analytics/devguides/reporting/mcf/v3/reference
        res = await clientMCF.request('data/mcf?' + new URLSearchParams(queryParameters), account.token);

        // Figure out response dimensions and metrics order
        const fields = res.columnHeaders.map((obj: any) => obj.name.substr(4));
        const isContainsSampledData = res.containsSampledData ? 1 : 0;
        report = (res.rows || []).map((datum: any) => {
          const fixed: Dictionary = {};
          fields.forEach(
            (f: any, i: any) => (fixed[f] = datum[i].primitiveValue || this.pathCounter(datum[i].conversionPathValue))
          );

          if (fixed.conversionDate) {
            fixed.conversionDate = clientMCF.dateFormatting(fixed.conversionDate);
          }

          fixed.date = start;
          fixed.isContainsSampledData = isContainsSampledData;

          return fixed;
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.analyticsAccounts || [];

    const configs = accounts.map(a => ({view_id: a.id}));

    const tasks: Dictionary<Omit<GoogleAnalyticsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private accountName(account: GoogleAnalyticsViews) {
    return `${account.name} (${account.id})`;
  }
}
