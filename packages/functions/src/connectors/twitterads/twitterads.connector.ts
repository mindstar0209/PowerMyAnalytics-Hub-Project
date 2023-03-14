import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {TwitterAdsAccount, TwitterAdsOAuthProvider} from './twitterads.oauth';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {accountsService} from '../../services';
import {
  TwitterAdsFormulaFields,
  TwitterAdsMetricGroups,
  TwitterAdsMicroCurrencyFields,
  TwitterAdsReportBreakdown,
  TwitterAdsReportType,
} from './twitterads.config';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {BadRequestError, ServerError} from '../../utils/errors/errors';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import * as express from 'express';

const moment = require('moment-timezone');

// 'account_analytics' is deprecated, see old code in pma-auth project
export type TwitterAdsType =
  | 'campaigns'
  | 'line_items'
  | 'promoted_tweets'
  | 'funding_instruments'
  | 'analytics_campaigns'
  | 'analytics'
  | 'analytics_platforms'
  | 'analytics_age'
  | 'analytics_gender'
  | 'analytics_languages'
  | 'analytics_locations'
  | 'analytics_promoted_tweet'
  | 'analytics_creative'
  | 'analytics_funding'
  | 'analytics_regions';

const TwitterAdsDimensionsTypes: TwitterAdsType[] = [
  'campaigns',
  'line_items',
  'promoted_tweets',
  'funding_instruments',
];
const TwitterAdsAnalyticsTypes: TwitterAdsType[] = [
  'analytics_campaigns',
  'analytics',
  'analytics_platforms',
  'analytics_age',
  'analytics_gender',
  'analytics_languages',
  'analytics_locations',
  'analytics_promoted_tweet',
  'analytics_creative',
  'analytics_funding',
  'analytics_regions',
];

export interface TwitterAdsReportDataConfig extends ReportDataConfig {
  type: TwitterAdsType;
  account_id: string;
  placement?: string;
  country_id?: string;
  page?: any;
}

export interface TwitterAdsSubAccount {
  id: string;
  name: string;
  timezone: string;
  approval_status: string;
}

export interface TwitterAdsCountry {
  id: string;
  name: string;
}

const campaignsJoin = {
  isUnique: true,
  keys: ['campaign_id'],
};

// for line item level analytics report
const lineItemsJoin = {
  isUnique: true,
  keys: ['line_item_id'],
  extra: {
    campaigns: campaignsJoin,
  },
};

export class TwitterAdsConnector extends DataConnector<
  TwitterAdsAccount,
  TwitterAdsOAuthProvider,
  TwitterAdsReportDataConfig
> {
  wwwConnectorId = 'twitter-ads';

  configMainKey = 'account_id';

  isCurrencySupported = true;

  dateRangeSensitive = {
    analytics_campaigns: 89,
    analytics: 89, // 90 days is allowed for non-segmented queries. For segmented queries, the maximum time range is 45 days.
    analytics_promoted_tweet: 89,
    analytics_creative: 89,
    analytics_funding: 89,
    analytics_platforms: 44,
    analytics_age: 44,
    analytics_gender: 44,
    analytics_languages: 44,
    analytics_locations: 44,
    analytics_regions: 44,
  };

  dateRangeExclusive = new Set<TwitterAdsType>(TwitterAdsAnalyticsTypes);
  dateRangeInvariant = new Set<TwitterAdsType>(TwitterAdsDimensionsTypes);

  tablesPriority = [
    'analytics_campaigns',
    'analytics',
    'analytics_promoted_tweet',
    'analytics_creative',
    'analytics_funding',
    'campaigns',
    'line_items',
    'promoted_tweets',
  ];

  tablesJoin = {
    analytics_campaigns: {
      campaigns: campaignsJoin,
    },
    analytics: {
      line_items: lineItemsJoin,
    },
    analytics_platforms: {
      line_items: lineItemsJoin,
    },
    analytics_age: {
      line_items: lineItemsJoin,
    },
    analytics_gender: {
      line_items: lineItemsJoin,
    },
    analytics_languages: {
      line_items: lineItemsJoin,
    },
    analytics_locations: {
      line_items: lineItemsJoin,
    },
    analytics_regions: {
      line_items: lineItemsJoin,
    },
    analytics_promoted_tweet: {
      promoted_tweets: {
        isUnique: true,
        keys: ['promoted_tweet_id'],
        extra: {
          line_items: lineItemsJoin,
        },
      },
    },
    line_items: {
      campaigns: campaignsJoin,
    },
    promoted_tweets: {
      line_items: lineItemsJoin,
    },
  };

  dataStudioConfig = {
    sourceNames: ['TWITTER_ADS'],
    appsScriptId: '1N1VPPhjH8KA2GtGeC8xmqoSKOOdGY91WCuADq_XWxrKM-AGC1IgQd_Sd',
    deploymentId: 'AKfycbx1C4cgZUTuV8TEaHoG9lH6kBsy7eznfPuzK0sye7MG-S8TLDW1Z1GzZ1J9_EVcKWzg',
    templateId: '142b4275-a87c-4a52-9671-73fc89d75a3e',
  };

  reportTypes: TwitterAdsType[] = TwitterAdsDimensionsTypes.concat(TwitterAdsAnalyticsTypes);

  constructor() {
    super('twitterads', new TwitterAdsOAuthProvider());
    this.init();
  }

  async schema(req?: express.Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    // Create a dictionary
    const schemaDict: Dictionary<SchemaItem> = {};
    schema.forEach(item => (schemaDict[item.name] = item));

    const addCostPerItem = (item: SchemaItem) => {
      const name = `cost_per_${item.name}`;
      schemaDict[name] = {
        name,
        tables: item.tables,
        label: 'Cost per ' + item.label,
        description: 'Cost per ' + item.description,
        dataType: 'NUMBER',
        formula: `SUM(billed_charge_local_micro)/SUM(${item.name})`,
        dependencies: item.dependencies,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      };
    };

    const addRateItem = (item: SchemaItem) => {
      const name = `${item.name}_rate`;
      schemaDict[name] = {
        name,
        tables: item.tables,
        label: item.label + ' Rate',
        description: item.description + ' Rate',
        dataType: 'NUMBER',
        formula: `SUM(${item.name})/SUM(impressions)`,
        dependencies: item.dependencies,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
          semanticType: 'PERCENT',
        },
      };
    };

    // Add "cost per"/"rate" formulas
    TwitterAdsFormulaFields.forEach(name => {
      addCostPerItem(schemaDict[name]);
      addRateItem(schemaDict[name]);
    });

    const newSchema = Object.values(schemaDict);
    this.fixSchemaCurrency(newSchema, req);

    return newSchema;
  }

  async accounts(token: Token): Promise<TwitterAdsSubAccount[]> {
    const accounts = await this.provider.requestSync('accounts', token, 'get');

    return accounts
      .filter((a: any) => a.approval_status === 'ACCEPTED')
      .map((a: any) => ({
        id: a.id,
        name: a.name,
        timezone: a.timezone,
        approval_status: a.approval_status,
      }));
  }

  async countries(token: Token): Promise<TwitterAdsCountry[]> {
    const countries = await this.provider.requestSync('targeting_criteria/locations', token, 'get', {
      location_type: 'COUNTRIES',
    });

    return countries.map((a: any) => ({
      id: a.targeting_value,
      name: a.name,
    }));
  }

  getConfigName(account: TwitterAdsAccount, config: any) {
    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: TwitterAdsAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await accountsService.update(this.provider.id(account), {accounts});

    const countriesReq = await this.countries(account.token);
    const countries = countriesReq.filter(country => country.name !== 'United States');
    countries.push({id: '', name: 'United States'});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      // {
      //   type: 'SELECT_SINGLE',
      //   name: 'country_id',
      //   displayName: 'Countries (needed only for region-specific reporting)',
      //   helpText: 'Select the country for region-specific reporting',
      //   integrations: {
      //     ga: false
      //   },
      //   options: countries.map(a => ({label: a.name + ' (' + a.id + ')', value: a.id}))
      // }
    ];
  }

  // input - object of arrays. returns array of objects
  buildData(metrics: {[key: string]: any[]}, numOfDays: number): any[] {
    const rows: any = new Array(numOfDays).fill(null).map(() => ({}));

    Object.entries(metrics).map(([key, val]) => {
      if (!val) {
        // if null
        return;
      }

      if (!Array.isArray(val)) {
        // if object - recursive call
        val = this.buildData(val as any, numOfDays);
      }

      // if array
      val.forEach((value, index) => (rows[index][key] = value));
    });

    return rows;
  }

  buildReportData(content: any, reportStatus: any, timezone: string): any[] {
    const start = new Date(moment.tz(reportStatus.start_time, timezone).format().substr(0, 19)); // convert + trim the timezone info
    const end = new Date(moment.tz(reportStatus.end_time, timezone).format().substr(0, 19));
    end.setDate(end.getDate() - 1);

    let dates: DateRange[] = [{start, end}]; // 'TOTAL'
    if (reportStatus.granularity === 'DAY') {
      dates = splitDateRange({start, end}, 1);
    }

    const entity = content.request.params.entity.toLowerCase();
    const segmentation_type = content.request.params.segmentation_type
      ? content.request.params.segmentation_type.toLowerCase()
      : null;

    const report = content.data
      .map((e: any) => {
        // for each entity
        return e.id_data
          .map((segmentData: any) => {
            // for each segment
            const metrics = segmentData.metrics; // segment metrics
            const segmentName = segmentData.segment ? segmentData.segment.segment_name : null;

            // build array of metrics for each day
            return this.buildData(metrics, dates.length).map((datum, index) => {
              const entityData: any = {};
              entityData[entity + '_id'] = e.id;
              if (segmentName) {
                entityData['segmentation_type_' + segmentation_type] = segmentName;
              }

              return {
                date: dates[dates.length - 1 - index].start, // dates array is backwards
                placement: content.request.params.placement,
                ...entityData,
                ...datum,
              };
            });
          })
          .reduce((a: any[], b: any[]) => a.concat(b), []);
      })
      .reduce((a: any[], b: any[]) => a.concat(b), []);

    // fix micro currency
    report.forEach((datum: any) => {
      if (datum.billed_charge_local_micro) {
        datum.billed_charge_local_micro = datum.billed_charge_local_micro / 1000000;
      }
    });

    return report;
  }

  async asyncReportStatus(account: TwitterAdsAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const req = await this.provider.request(`stats/jobs/accounts/${config.account_id}`, account.token, 'get', {
      job_ids: reportInfo,
    });

    const reportStatus = req.data[0];
    console.log('reportStatus', reportStatus);

    if (reportStatus.status === 'SUCCESS') {
      return reportStatus;
    }

    if (reportStatus.status === 'PROCESSING') {
      return false;
    }

    if (reportStatus.status === 'FAILED') {
      throw new Error('report status - FAILED');
    }

    throw new ServerError(`Explore report status - ${reportStatus.status}`);
  }

  async asyncReportData(
    account: TwitterAdsAccount,
    dateRange: DateRange,
    config: TwitterAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const subAccount = (account.accounts || []).find(a => a.id === config.account_id);
    if (!subAccount) {
      throw new BadRequestError('Account not found');
    }

    const res: string = (await new RemoteUnZipper(reportStatus.url, 'gz').load()) as string;
    const content = JSON.parse(res);
    console.info('done downloading');

    const timezone = subAccount.timezone;
    const report = this.buildReportData(content, reportStatus, timezone);

    return new DataResponse(report);
  }

  async reportData(account: TwitterAdsAccount, dateRange: DateRange, config: TwitterAdsReportDataConfig) {
    let req: DataResponse, res: any[] | any, report: any[];

    // Dimensions reports
    switch (config.type) {
      case 'campaigns':
        // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/campaigns
        req = await this.provider.request(`accounts/${config.account_id}/campaigns`, account.token, 'get', {
          count: 1000,
          ...config.page,
        });
        res = req.data;

        report = res.map((datum: any) => {
          datum.campaign_id = datum.id;
          delete datum.id;
          datum.campaign_name = datum.name;
          delete datum.name;

          datum.reasons_not_servable = datum.reasons_not_servable ? datum.reasons_not_servable.join(',') : null;

          (TwitterAdsMicroCurrencyFields[config.type] as string[]).forEach(f => {
            datum[f] = datum[f] / 1000000;
          });

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'line_items':
        // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/line-items
        req = await this.provider.request(`accounts/${config.account_id}/line_items`, account.token, 'get', {
          count: 1000,
          ...config.page,
        });
        res = req.data;

        report = res.map((datum: any) => {
          datum.line_item_id = datum.id;
          delete datum.id;
          datum.line_item_name = datum.name;
          delete datum.name;

          datum.placements = datum.placements.join(',');
          datum.categories = datum.categories.join(',');

          (TwitterAdsMicroCurrencyFields[config.type] as string[]).forEach(f => {
            datum[f] = datum[f] / 1000000;
          });

          // differentiate from the campaign budget fields
          datum.line_item_total_budget_amount_local_micro = datum.total_budget_amount_local_micro;
          delete datum.total_budget_amount_local_micro;
          datum.line_item_daily_budget_amount_local_micro = datum.daily_budget_amount_local_micro;
          delete datum.daily_budget_amount_local_micro;

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'promoted_tweets':
        // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/promoted-tweets
        req = await this.provider.request(`accounts/${config.account_id}/promoted_tweets`, account.token, 'get', {
          count: 1000,
          with_deleted: true, // #2939
          ...config.page,
        });
        res = req.data;

        report = res.map((datum: any) => {
          datum.promoted_tweet_id = datum.id;
          delete datum.id;

          return datum;
        });

        let tweetsRes: any[] = [];
        const tweetIds = report.map(t => t.tweet_id);
        await Promise.all(
          chunkArray(tweetIds, 200).map(async chunk => {
            // get tweets - https://developer.twitter.com/en/docs/twitter-ads-api/creatives/api-reference/tweets
            const tweetsReq = await this.provider.request(
              `accounts/${config.account_id}/tweets`,
              account.token,
              'get',
              {
                tweet_ids: chunk.join(','),
                tweet_type: 'PUBLISHED',
                trim_user: true,
                timeline_type: 'ALL',
              }
            );
            tweetsRes = tweetsRes.concat(tweetsReq.data);
          })
        );

        // map tweet_id -> tweet dimensions
        const tweets: Dictionary = {};
        tweetsRes.forEach((t: any) => {
          tweets[t.id_str] = {
            text: t.full_text,
            link: `https://twitter.com/${account.id}/status/${t.id_str}`,
            name: t.name, // https://twittercommunity.com/t/ads-api-tweets-returned-with-missing-ad-name-tweet-name/168944
          };
        });

        // add the tweet dimensions to promoted tweet
        report.forEach((datum: any) => {
          datum.tweet = tweets[datum.tweet_id];
        });

        return new DataResponse(report, req.extras);
      case 'funding_instruments':
        // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/funding-instruments
        req = await this.provider.request(`accounts/${config.account_id}/funding_instruments`, account.token, 'get', {
          count: 1000,
          ...config.page,
        });
        res = req.data;

        report = res.map((datum: any) => {
          datum.funding_instrument_id = datum.id;
          delete datum.id;
          datum.funding_instrument_name = datum.description;
          delete datum.description;

          datum.reasons_not_able_to_fund = datum.reasons_not_able_to_fund.join(',');

          (TwitterAdsMicroCurrencyFields[config.type] as string[]).forEach(f => {
            datum[f] = datum[f] / 1000000;
          });

          return datum;
        });

        return new DataResponse(report, req.extras);

      // // TODO GET 'media_creative' info - we don't have an example for 'media_creative' in all users
      // // GET media_creative.account_media_id https://developer.twitter.com/en/docs/ads/campaign-management/api-reference/media-creatives
      // // GET account_media_id info https://developer.twitter.com/en/docs/ads/creatives/api-reference/account-media
    }

    // Analytics reports
    if (!(config.type in TwitterAdsReportType)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    let granularity = 'DAY';
    let metricsGroups = Object.keys(TwitterAdsMetricGroups);
    if (config.fields) {
      if (!config.fields.includes('date')) {
        granularity = 'TOTAL';
      }

      // query only the metrics groups that have metrics in config fields
      metricsGroups = metricsGroups.filter(group => subsetFields(TwitterAdsMetricGroups[group], config.fields).length);
    }

    // for report by regions, default US
    const country: any = {};
    if (config.type === 'analytics_regions') {
      if (config.country_id === '') {
        country.country = '96683cc9126741d1';
      } else if (config.country_id) {
        country.country = config.country_id;
      }
    }

    const jobs: string[] = [];
    const entity = (TwitterAdsReportType[config.type] as any).toUpperCase();

    // get active entities - in date range of 90, controlled by dateSensitivity
    // https://developer.twitter.com/en/docs/twitter-ads-api/analytics/api-reference/active-entities
    const entities = await this.provider.request(
      `stats/accounts/${config.account_id}/active_entities`,
      account.token,
      'get',
      {
        entity,
        start_time: toShortISO(dateRange.start) + 'T00:00:00Z',
        end_time: toShortISO(dateRange.end) + 'T00:00:00Z',
      }
    );

    const entitiesByPlacement = entities.data
      .filter((e: any) => e.placements.find((p: string) => p === config.placement))
      .map((e: any) => e.entity_id);

    // case no active entities - return padded array
    if (!entitiesByPlacement.length) {
      return new DataResponse([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
    }

    // allow 20 entities per report
    await Promise.all(
      chunkArray(entitiesByPlacement, 20).map(async reportEntitiesChunk => {
        // https://developer.twitter.com/en/docs/twitter-ads-api/analytics/api-reference/asynchronous
        const jobReq: any = await this.provider.request(
          `stats/jobs/accounts/${config.account_id}`,
          account.token,
          'post',
          {
            entity: entity, // TODO explore reporting ORGANIC_TWEET
            entity_ids: reportEntitiesChunk.join(','),
            start_time: toShortISO(dateRange.start),
            end_time: toShortISO(dateRange.end),
            granularity,
            metric_groups: metricsGroups.join(','),
            placement: config.placement,
            segmentation_type: TwitterAdsReportBreakdown[config.type],
            ...country,
          }
        );
        const job = jobReq.data;

        jobs.push(job.id);
      })
    );

    return new AsyncDataResponse(jobs);
  }

  queries(account: TwitterAdsAccount) {
    const adAccounts: TwitterAdsSubAccount[] = account.accounts || [];

    const configs: any = adAccounts.map(a => ({account_id: a.id}));
    const analyticsConfigs: any = adAccounts
      .map(a => [
        {account_id: a.id, placement: 'ALL_ON_TWITTER'},
        {account_id: a.id, placement: 'PUBLISHER_NETWORK'},
      ])
      .reduce((a, b) => a.concat(b), []);

    const tasks: Dictionary<Omit<TwitterAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    TwitterAdsDimensionsTypes.forEach(t => (tasks[t] = configs));
    TwitterAdsAnalyticsTypes.forEach(t => (tasks[t] = analyticsConfigs));

    // regions reporting disabled because of selecting a country is confusing - https://github.com/Power-My-Analytics/issues/issues/2939#issuecomment-1239566116
    // tasks.analytics_regions = tasks.analytics_regions.map(t => ({...t, country_id: ''}));
    delete tasks['analytics_regions'];

    return tasks;
  }

  private adAccountName(adAccount: TwitterAdsSubAccount) {
    return adAccount.name;
  }
}
