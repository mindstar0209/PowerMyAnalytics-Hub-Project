import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {TikTokAccount, TikTokOAuthProvider} from './tiktok.oauth';
import fetch from 'node-fetch';
import {toShortISO} from '../../../../shared/utils/date/date';
import {
  tiktokAdsMetrics,
  tiktokAudience,
  tiktokAudienceMetrics,
  tiktokDimensions,
  tiktokInAppEventMetrics,
  tiktokInAppEventTotalValueMetrics,
  tiktokLevels,
  tiktokOnOffStatus,
  tiktokStatus,
} from './tiktok.config';
import {pick} from 'lodash';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {Request} from 'express';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {Task} from '../../background/tasker/tasker';
import {accountsService} from '../../services';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';

export type TikTokType =
  | 'ads'
  | 'ads_age_gender'
  | 'ads_country_code'
  | 'ads_platform'
  | 'ads_placement'
  | 'campaigns_dimensions'
  | 'adsgroups_dimensions'
  | 'ads_dimensions'
  | 'balance';

export interface TikTokReportDataConfig extends ReportDataConfig {
  type: TikTokType;
  account_id: string;
  page?: any;
}

export interface TikTokSubAccount {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  balance: number;
}

export class TikTokConnector extends MigratedDataConnector<TikTokAccount, TikTokOAuthProvider, TikTokReportDataConfig> {
  configMainKey = 'account_id';

  lifetimeReporting: any = {
    balance: ['date', [this.configMainKey]],
  };
  dateRangeSensitive = {
    ads: 30,
    ads_age_gender: 30,
    ads_country_code: 30,
    ads_platform: 30,
    ads_placement: 30,
  };
  dateRangeInvariant = new Set<TikTokType>(['campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions']);

  tablesPriority = ['campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions', 'ads'];
  tablesJoin = {
    ads: {
      ads_dimensions: {
        isUnique: true,
        keys: ['ad_id'],
        extra: {
          adsgroups_dimensions: {
            isUnique: true,
            keys: ['adgroup_id'],
            extra: {
              campaigns_dimensions: {
                isUnique: true,
                keys: ['campaign_id'],
              },
            },
          },
        },
      },
      adsgroups_dimensions: {
        isUnique: true,
        keys: ['adgroup_id'],
        extra: {
          campaigns_dimensions: {
            isUnique: true,
            keys: ['campaign_id'],
          },
        },
      },
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    ads_dimensions: {
      adsgroups_dimensions: {
        isUnique: true,
        keys: ['adgroup_id'],
        extra: {
          campaigns_dimensions: {
            isUnique: true,
            keys: ['campaign_id'],
          },
        },
      },
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    adsgroups_dimensions: {
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: [],
    medium: [],
    campaign: ['campaign_name'],
    adCost: ['spend'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1EdqKC4cyTwel2LrOioaaUW-CWp-HhvKYdr9asfMIM2Rqhs2SXm93-gCY',
    deploymentId: 'AKfycbwPPMPObMT5pbSDZqV4vFOdbWt-Bl2Wa4AtE9zmgX7MOQoktSMMOFVDAeTDejSCNxU',
    templateId: 'fa79f58c-29b0-4563-b4a6-f8a49c0c00ec',
  };

  reportTypes: TikTokType[] = [
    'ads',
    'ads_age_gender',
    'ads_country_code',
    'ads_platform',
    'ads_placement',
    'campaigns_dimensions',
    'adsgroups_dimensions',
    'ads_dimensions',
    'balance',
  ];

  constructor() {
    super('tiktok', new TikTokOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: TikTokSubAccount[] = (req as any).accountSnapshot.get('advertisers') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these tiktok advertisers');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    // Add extraction formulas
    const totalMetrics: string[] = tiktokInAppEventMetrics.map(m => 'total_' + m); // there are two type of metrics - the total counts and the unique times, of actions
    for (const metric of Array.from(tiktokInAppEventMetrics).concat(totalMetrics)) {
      let label, description;
      if (metric.startsWith('total_')) {
        label = 'Cost per ' + readableName(metric.replace('total_', ''));
        description = label;
      } else {
        label = 'Cost per Unique ' + readableName(metric);
        description = `The average cost for each unique ${readableName(metric)} event that is attributed to your ads.`;
      }

      schema.push({
        name: `cost_per_${metric}`,
        tables: ['ads'],
        label: label,
        description: description,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(${metric})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      });
    }

    for (const metric of tiktokInAppEventMetrics) {
      schema.push({
        name: `${metric}_rate`,
        tables: ['ads'],
        label: `Unique ${readableName(metric)} Rate`,
        description: `The percentage of unique ${readableName(metric)} events out of all app install events.`,
        dataType: 'NUMBER',
        formula: `SUM(${metric})/SUM(app_install) / 100`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }

    for (const metric of tiktokInAppEventTotalValueMetrics) {
      schema.push({
        name: `value_per_total_${metric}`,
        tables: ['ads'],
        label: `Value per ${readableName(metric)}`,
        description: `Value per ${readableName(metric)}`,
        dataType: 'NUMBER',
        formula: `SUM(total_${metric}_value)/SUM(total_${metric})`,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      });
    }

    // Add currency field
    schema.push({
      name: 'currency',
      tables: this.reportTypes,
      label: 'Currency',
      description: 'The currency of the account',
      dataType: 'STRING',
      dependencies: [this.configMainKey],
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });

    return schema;
  }

  async accounts(token: Token): Promise<TikTokSubAccount[]> {
    // https://ads.tiktok.com/marketing_api/docs?id=1738455508553729
    const url = `${this.provider.config.tokenHost}open_api/v1.3/oauth2/advertiser/get?secret=${this.provider.config.clientSecret}&app_id=${this.provider.config.clientId}`;
    const res = await fetch(url, {headers: {'Access-Token': token.access_token}});
    const json = await res.json();
    this.provider.handleErrors(res, json);

    const ids = json.data.list.map((advertiser: any) => advertiser.advertiser_id);
    let advertisers: any[] = [];
    if (ids.length) {
      await Promise.all(
        chunkArray(ids, 100).map(async advertisersIdsChunk => {
          // the amount of advertiser ids per request limit to 100
          // https://ads.tiktok.com/marketing_api/docs?id=1739593083610113
          const advertisersChunkReq = await this.provider.request('advertiser/info/', token, {
            advertiser_ids: this.arrayToString(advertisersIdsChunk),
          });

          const advertisersChunk = advertisersChunkReq.data.list;
          advertisers = advertisers.concat(advertisersChunk);
        })
      );
    }

    return advertisers.map((a: any) => ({
      id: a.advertiser_id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone,
      balance: a.balance,
    }));
  }

  getConfigName(account: TikTokAccount, config: any) {
    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: TikTokAccount): Promise<ConfigItem[]> {
    const advertisers = await this.accounts(account.token);

    await accountsService.update(this.provider.id(account), {advertisers});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Advertisers',
        helpText: 'Select the advertisers you want to report on',
        options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  async reportData(
    account: TikTokAccount,
    dateRange: DateRange,
    config: TikTokReportDataConfig
  ): Promise<DataResponse> {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new UnrecoverableError('Ad account not found');
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    let req: DataResponse, res: any, report: any[], otherParams: any;
    switch (config.type) {
      case 'ads':
      case 'ads_age_gender':
      case 'ads_country_code':
      case 'ads_platform':
      case 'ads_placement':
        let dimensions: string[] = [];
        let granularity: string | null = 'stat_time_day';
        let metrics: string[] = [];
        let reportType, level;

        reportType = 'AUDIENCE';
        level = 'AUCTION_ADVERTISER';
        if (config.type === 'ads') {
          reportType = 'BASIC';
          level = 'AUCTION_AD';
          metrics = tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);
          dimensions.push('ad_id');
          if (config.fields && config.fields.includes('reach')) {
            granularity = config.fields.includes('date') ? 'stat_time_day' : null;
            const possibleLevels = subsetFields(tiktokDimensions['ads'], config.fields);
            const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
            level = tiktokLevels[levelDimension];
            dimensions = [levelDimension];

            const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
            const metricsFields = subsetFields(tiktokAdsMetrics, config.fields);
            metrics = metricsDimensions.concat(metricsFields);
          }
        } else {
          // Audience breakdowns
          metrics = tiktokAudienceMetrics;
          dimensions.push('advertiser_id');
          dimensions = dimensions.concat(tiktokDimensions[config.type]);
        }

        if (granularity) {
          dimensions.push(granularity);
        }

        otherParams = {
          advertiser_id: config.account_id,
          report_type: reportType,
          data_level: level,
          start_date: start,
          end_date: end,
          metrics: this.arrayToString(metrics),
          dimensions: this.arrayToString(dimensions),
          page_size: 1000,
          ...config.page,
        };

        // https://ads.tiktok.com/marketing_api/docs?id=1740302848100353
        req = await this.provider.request('report/integrated/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          datum.dimensions.date = datum.dimensions.stat_time_day || start;
          delete datum.dimensions.stat_time_day;

          if (config.type === 'ads_placement') {
            datum.dimensions.placement_id = datum.dimensions.placement; // Preserve the original field name
            delete datum.dimensions.placement;
          }

          datum.metrics.real_time_result =
            datum.metrics.real_time_result === '-' ? null : datum.metrics.real_time_result;

          const allFields = {...datum.metrics, ...datum.dimensions};
          const array = ['gender', 'age', 'country_code', 'platform', 'placement'];
          array.forEach(f => (allFields[f] === 'None' ? (allFields[f] = null) : allFields[f]));

          return allFields;
        });

        // readable audience dimensions
        if (reportType === 'AUDIENCE') {
          Object.keys(tiktokAudience).forEach(d => {
            if (dimensions.includes(d.split('_')[0])) {
              // placement is actually placement_id
              report.forEach(datum => {
                datum[d] = tiktokAudience[d][datum[d]] || readableName(datum[d]);
              });
            }
          });
        }
        // generate null rows for dates that not in the report
        if (!config.page) {
          // padding only on first page with start and end date
          report = report.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
        }

        return new DataResponse(report, req.extras);
      case 'campaigns_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page,
        };

        req = await this.provider.request('campaign/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          delete datum.advertiser_id;

          datum.status = tiktokStatus[config.type][datum.secondary_status];
          datum.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX
          datum.opt_status = tiktokOnOffStatus[datum.operation_status];

          return datum;
        });
        return new DataResponse(report, req.extras);

      case 'adsgroups_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page,
        };

        // https://ads.tiktok.com/marketing_api/docs?id=1739314558673922
        req = await this.provider.request('adgroup/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          const adGroupData: any = pick(datum, [
            'create_time',
            'modify_time',
            'schedule_start_time',
            'schedule_end_time',
            'schedule_type',
            'adgroup_id',
            'campaign_id',
            'adgroup_name',
            'bid_type',
            'conversion_bid',
            'budget',
            'budget_mode',
          ]);

          adGroupData.optimize_goal = datum.optimization_goal;
          adGroupData.bid = datum.bid_price;
          adGroupData.adgroup_status = tiktokStatus[config.type][datum.secondary_status];
          adGroupData.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX

          return adGroupData;
        });

        return new DataResponse(report, req.extras);

      case 'ads_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          filtering: JSON.stringify({primary_status: 'STATUS_ALL'}), // get also deleted ads
          page_size: 1000,
          ...config.page,
        };

        // https://ads.tiktok.com/marketing_api/docs?id=1735735588640770
        req = await this.provider.request('ad/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          const adData: any = pick(datum, [
            'ad_id',
            'adgroup_id',
            'campaign_id',
            'create_time',
            'modify_time',
            'landing_page_url',
            'ad_text',
            'ad_name',
            'call_to_action',
          ]);

          adData.ad_status = tiktokStatus[config.type][datum.secondary_status];

          // TODO host for images ids (need to be tested): https://p21-ad-sg.ibyteimg.com/origin/${image_id}
          // TODO: http://p0.ipstatp.com/origin/${image_id}
          if (datum.image_ids.length && datum.image_ids[0]) {
            adData.image_url = `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`;
          }

          return adData;
        });

        return new DataResponse(report, req.extras);
      case 'balance':
        report = [
          {
            date: toShortISO(new Date()),
            balance: adAccount.balance,
          },
        ];

        return new DataResponse(report);

      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    const configs = accounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<TikTokReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  async formatReportData(data: Dictionary[], account?: TikTokAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: TikTokSubAccount[] = account.advertisers || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum[this.configMainKey]]));
    }

    return data;
  }

  canRun(task: Task, management: any): boolean {
    const counter = management.all || 0;
    return counter < 10; // 20 requests per second, 250,000 requests per day (all limits are per app)
  }

  localPreRun(task: Task, management: any, exists = false): void {
    if (!management.all) {
      management.all = 0;
    }
    management.all++;
  }

  private adAccountName(adAccount: TikTokSubAccount) {
    return adAccount.name;
  }

  private arrayToString(arr: string[]): string {
    return `[${arr.map(f => `"${f}"`).join(',')}]`;
  }
}
