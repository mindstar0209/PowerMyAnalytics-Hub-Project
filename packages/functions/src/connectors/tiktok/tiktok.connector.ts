import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {TikTokAccount, TikTokOAuthProvider} from './tiktok.oauth';
import fetch from 'node-fetch';
import {AccountsService} from '../../services/accounts.service';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {
  tiktokAudience,
  tiktokAudienceDimensions,
  tiktokDimensions,
  tiktokLevels,
  tiktokMetrics,
  tiktokStatus
} from './tiktok.config';
import {pick} from 'lodash';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {Request} from 'express';
import {readableName} from '../../utils/snake-to-camel/readable-name';


export type TikTokType =
  'ads'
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

export class TikTokConnector extends DataConnector<TikTokAccount, TikTokOAuthProvider, TikTokReportDataConfig> {
  configMainKey = 'account_id';

  lifetimeReporting: any = {
    balance: ['date', [this.configMainKey]]
  };
  dateRangeSensitive = {
    ads: 30
  };
  dateRangeInvariant = new Set<TikTokType>(['campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions']);

  tablesPriority = ['ads', 'campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions'];
  tablesJoin = {
    ads: {
      ads_dimensions: {
        keys: ['ad_id'],
        extra: {
          adsgroups_dimensions: {
            keys: ['adgroup_id'],
            extra: {
              campaigns_dimensions: {
                keys: ['campaign_id']
              }
            }
          }
        }
      },
      adsgroups_dimensions: {
        keys: ['adgroup_id'],
        extra: {
          campaigns_dimensions: {
            keys: ['campaign_id']
          }
        }
      },
      campaigns_dimensions: {
        keys: ['campaign_id']
      }
    },
    ads_dimensions: {
      adsgroups_dimensions: {
        keys: ['adgroup_id'],
        extra: {
          campaigns_dimensions: {
            keys: ['campaign_id']
          }
        }
      },
      campaigns_dimensions: {
        keys: ['campaign_id']
      }
    },
    adsgroups_dimensions: {
      campaigns_dimensions: {
        keys: ['campaign_id']
      }
    }
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: [],
    medium: [],
    campaign: ['campaign_name'],
    adCost: ['stat_cost'],
    adClicks: ['click_cnt'],
    impressions: ['show_cnt']
  };

  dataStudioConfig = {
    appsScriptId: '1EdqKC4cyTwel2LrOioaaUW-CWp-HhvKYdr9asfMIM2Rqhs2SXm93-gCY',
    deploymentId: 'AKfycbwPPMPObMT5pbSDZqV4vFOdbWt-Bl2Wa4AtE9zmgX7MOQoktSMMOFVDAeTDejSCNxU',
    templateId: '3f43fa9a-5161-4dbb-8c8d-a72c2d490559'
  };

  reportTypes: TikTokType[] = ['ads', 'campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions', 'balance'];

  constructor() {
    super('tiktok', new TikTokOAuthProvider());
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
        throw new BadRequestError('You seem to not have access to one or more of these tiktok advertisers');
      }

      this.accountSchemaCurrency(schema, accounts.map(a => a.currency));
    }

    return schema;
  }

  async accounts(token: Token): Promise<TikTokSubAccount[]> {
    const res = await fetch(`${this.provider.config.tokenHost}open_api/oauth2/advertiser/get?access_token=${token.access_token}&secret=${this.provider.config.clientSecret}&app_id=${this.provider.config.clientId}`);
    const text = this.provider.fixIds(await res.text());
    const json = JSON.parse(text);

    const ids = json.data.list.map((advertiser: any) => advertiser.advertiser_id);

    const accountsReq = await this.provider.request('advertiser/info/', token, {
      advertiser_ids: this.arrayToString(ids)
    });

    const accounts = accountsReq.data;

    return accounts.map((a: any) => ({
      id: a.id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone,
      balance: a.balance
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

    await AccountsService.update(this.provider.id(account), {advertisers});

    return [{
      type: 'SELECT_MULTIPLE',
      name: this.configMainKey,
      displayName: 'Advertisers',
      helpText: 'Select the advertiser you want to report on',
      options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id}))
    }];
  }

  requestLevel(fields: string[]): string {
    const fieldsSet = new Set(fields);
    for (const level of ['ad_id', 'adgroup_id']) {
      if (fieldsSet.has(level)) {
        return level;
      }
    }

    if (fieldsSet.has('real_time_result')) { // result metric cant be reached in campaign of advertiser level
      return 'adgroup_id';
    }

    if (fieldsSet.has('campaign_id')) {
      return 'campaign_id';
    }

    return 'advertiser_id';
  }

  async reportData(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig): Promise<DataResponse> {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new UnrecoverableError('Ad account not found');
    }

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    let req: DataResponse, res: any, report: any[], otherParams: any;
    switch (config.type) {
      case 'ads':
        let metrics = subsetFields(tiktokDimensions.concat(tiktokMetrics), config.fields);
        let dimensions: string[] = [];
        if (!config.fields || config.fields.includes((this.dateColumn))) { // Ask for totals if live request and date not in fields
          dimensions.push('stat_time_day');
        }

        let reportType = 'BASIC';
        let requestedLevel = 'ad_id';
        let level = tiktokLevels[requestedLevel];
        if (config.fields) {
          requestedLevel = this.requestLevel(config.fields);
          level = tiktokLevels[requestedLevel];

          // Audience breakdowns
          const configAudienceDimensions = subsetFields(tiktokAudienceDimensions, config.fields);
          if (configAudienceDimensions.length > 0) {
            if (configAudienceDimensions.length === 1 || subsetFields(['age', 'gender'], configAudienceDimensions).length === 2) {
              dimensions = dimensions.concat(configAudienceDimensions);
            } else {
              throw new BadRequestError('Can\'t mix and match audience dimensions beside age and gender');
            }

            reportType = 'AUDIENCE';
            requestedLevel = 'advertiser_id';
            level = tiktokLevels[requestedLevel];
            metrics = subsetFields(tiktokMetrics, config.fields); // override metrics in case that client want campaign/adgroup/ad id (force to advertiser level)
          }
        }
        dimensions.push(requestedLevel);

        otherParams = {
          advertiser_id: config.account_id,
          report_type: reportType,
          data_level: level,
          start_date: start,
          end_date: end,
          metrics: this.arrayToString(metrics.filter(f => (f !== requestedLevel))),
          dimensions: this.arrayToString(dimensions),
          page_size: 1000,
          ...config.page
        };

        req = await this.provider.request(`reports/integrated/get/`, account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          datum.dimensions.date = datum.dimensions.stat_time_day ? datum.dimensions.stat_time_day : toShortISO(dateRange.start); // totals case use date range start
          delete datum.dimensions.stat_time_day;

          datum.metrics.real_time_result = datum.metrics.real_time_result === '-' ? null : datum.metrics.real_time_result;

          return {...datum.metrics, ...datum.dimensions};
        });

        // readable audience dimensions
        if (reportType === 'AUDIENCE') {
          Object.keys(tiktokAudience).forEach(d => {
            if (dimensions.includes(d.split('_')[0])) { // placement is actually placement_id
              report.forEach(datum => {
                datum[d] = tiktokAudience[d][datum[d]];
              });
            }
          });
        }

        // generate null rows for dates that not in the report
        if (!config.page && !config.fields) { // padding only on first page with start and end date
          report = report.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
        }

        return new DataResponse(report, req.extras);
      case 'campaigns_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page
        };

        req = await this.provider.request('campaign/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          delete datum.advertiser_id;

          datum.opt_status = tiktokStatus[datum.opt_status] ? tiktokStatus[datum.opt_status] : readableName(datum.opt_status);
          datum.budget_mode = readableName(datum.budget_mode.substr(12)); // enum BUDGET_MODE_XXXXX

          return datum;
        });
        return new DataResponse(report, req.extras);

      case 'adsgroups_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page
        };

        req = await this.provider.request('adgroup/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          const adGroupData: any = pick(datum, [
            'create_time', 'modify_time', 'schedule_start_time', 'schedule_end_time',
            'schedule_type', 'adgroup_id', 'campaign_id', 'adgroup_name',
            'bid_type', 'conversion_bid', 'budget', 'budget_mode', 'bid', 'status', 'optimize_goal', 'opt_status'
          ]);

          adGroupData.adgroup_status = tiktokStatus[datum.opt_status] ? tiktokStatus[datum.opt_status] : readableName(datum.opt_status);
          adGroupData.budget_mode = readableName(datum.budget_mode.substr(12)); // enum BUDGET_MODE_XXXXX

          return adGroupData;
        });

        return new DataResponse(report, req.extras);

      case 'ads_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          filtering: JSON.stringify({primary_status: 'STATUS_ALL'}), // get also deleted ads
          page_size: 1000,
          ...config.page
        };
        req = await this.provider.request('ad/get/', account.token, otherParams);
        res = req.data.list;

        report = res.map((datum: any) => {
          const adData: any = pick(datum, [
            'ad_id', 'adgroup_id', 'campaign_id', 'create_time', 'modify_time',
            'landing_page_url', 'ad_text', 'ad_name', 'call_to_action', 'status', 'opt_status'
          ]);

          adData.ad_status = tiktokStatus[datum.opt_status] ? tiktokStatus[datum.opt_status] : readableName(datum.opt_status);

          // TODO host for images ids (need to be tested): https://p21-ad-sg.ibyteimg.com/origin/${image_id}
          // TODO: http://p0.ipstatp.com/origin/${image_id}
          adData.image_url = `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`;
          return adData;
        });

        return new DataResponse(report, req.extras);

      // case 'ads_audience':
      //   otherParams = {
      //     advertiser_id: config.account_id,
      //     start_date: start,
      //     end_date: end,
      //     ad_ids: '[1671678826893366]', // limited to 100 ad ids
      //     // fields: '["stat_datetime", "age", "country_id", "gender", "language", "platform"]',
      //     dimensions: '["DAY", "AGE", "GENDER"]' // more dimensions: Country, Language, Placements, Platform, DAY
      //   };
      //
      //   res = await this.provider.request('audience/ad/get/', account.token, 'ads_dimensions', otherParams);
      //
      //   console.log("ads_audience INFO: ", require('util').inspect(res, {showHidden: false, depth: null}))
      //
      //   report = [];
      //   return new DataResponse(report, res.extras);

      case 'balance':
        report = [{
          date: toShortISO(new Date()),
          balance: adAccount.balance
        }];

        return new DataResponse(report);

      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    const configs = accounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<TikTokReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private adAccountName(adAccount: TikTokSubAccount) {
    return adAccount.name;
  }

  private arrayToString(arr: string[]): string {
    return `[${arr.map(f => `"${f}"`).join(',')}]`;
  }

}
