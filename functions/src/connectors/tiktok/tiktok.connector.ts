import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {TikTokAccount, TikTokOAuthProvider} from "./tiktok.oauth";
import fetch from "node-fetch";
import {AccountsService} from "../../services/accounts.service";
import {toShortISO} from "../../../../shared/utils/date/date";
import {subsetFields} from "../../utils/subset-fields/subset-fields";
import {tiktokDimensions, tiktokGroupBy, tiktokMetrics} from "./tiktok.config";

export type TikTokType =
  'ads'
  | 'campaigns_dimensions'
  | 'adsgroups_dimensions'
  | 'ads_dimensions';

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
}

export class TikTokConnector extends DataConnector<TikTokAccount, TikTokOAuthProvider, TikTokReportDataConfig> {
  configMainKey = 'account_id';

  dateRangeSensitive = {
    ads: 30
  };
  dateRangeInvariant = new Set<TikTokType>(['campaigns_dimensions', 'adsgroups_dimensions', 'ads_dimensions']);

  // taboola ga is on campaign level only
  googleAnalyticsConfig = { // TODO
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['tracking_code'],
    adCost: ['spent'],
    adClicks: ['clicks'],
    impressions: ['impressions']
  };

  dataStudioConfig = {
    appsScriptId: '1XsvnAhnp7l3X5Ie4A3YrybTtkLCgB46ISYDcjQBXkb54g7T3JsOjtSGl', // TODO
    deploymentId: 'AKfycbz4NefnulCw90uuptalLGof2RYfsxKj1jArYGC6SAcYfuD-Slgz_3AjvY5XnW_YZCY', // TODO
    templateId: '6887acce-f08a-4d5b-b7df-08604821b425' // TODO
  };

  reportTypes: TikTokType[] = ['ads', 'campaigns_dimensions', 'adsgroups_dimensions', "ads_dimensions"];

  constructor() {
    super('tiktok', new TikTokOAuthProvider());
  }

  // async schema(req?: Request, forceAdmin = false, ttl: number = hourTime): Promise<SchemaItem[]> {
  //   const schema = await super.schema(req, forceAdmin, ttl);
  //
  //   if (req && 'accountSnapshot' in req) {
  //     const config = this.getReqConfig(req);
  //     const relevantAccountIds = config[this.configMainKey] as Set<string>;
  //     console.log('relevantAccountIds', relevantAccountIds);
  //
  //     const allAccounts: TikTokSubAccount[] = (req as any).accountSnapshot.get('accounts') || [];
  //     const accounts = allAccounts.filter(({account_id}: any) => relevantAccountIds.has(account_id));
  //     if (accounts.length < relevantAccountIds.size) {
  //       throw new BadRequestError('You seem to not have access to one or more of these taboola accounts');
  //     }
  //
  //     this.accountSchemaCurrency(schema, accounts.map(a => a.currency));
  //   }
  //
  //   return schema;
  // }

  async accounts(token: Token): Promise<TikTokSubAccount[]> {
    const res = await fetch(`${this.provider.config.tokenHost}open_api/oauth2/advertiser/get?access_token=${token.access_token}&secret=${this.provider.config.clientSecret}&app_id=${this.provider.config.clientId}`);
    const text = this.provider.fixIds((await res.text()));
    const json = JSON.parse(text);

    const ids = json.data.list.map((advertiser: any) => advertiser.advertiser_id);

    const accountsReq = await this.provider.request('advertiser/info/', token, 'advertisers', {
      advertiser_ids: `[${ids.join(',')}]`
    });

    const accounts = accountsReq.data as any;

    return accounts.map((a: any) => ({
      id: a.id,
      name: a.name,
      currency: a.currency,
      timezone: a.timezone
    }));
  }

  private adAccountName(adAccount: TikTokSubAccount) {
    return adAccount.name;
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
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Advertisers',
      helpText: 'Select the advertiser you want to report on',
      options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id}))
    }]
  }

  requestLevel(fields: string[]): string {
    const fieldsPrefixSet = new Set(fields.map(f => f.split('_')[0]));
    for (const level of ['ad', 'adgroup']) {
      if (fieldsPrefixSet.has(level)) {
        return level;
      }
    }

    if (fieldsPrefixSet.has('effect')) { //effect_cnt metric cant be reached in campaign of advertiser level
      return 'adgroup';
    }

    if (fieldsPrefixSet.has('campaign')) {
      return 'campaign'
    }

    return 'advertiser'
  }

  arrayToString(arr: string[]): string {
    return `[${arr.map(f => `"${f}"`).join(',')}]`
  }

  async reportData(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    let req: DataResponse, res: any, report: any[], otherParams: any;
    switch (config.type) {
      case 'ads':
        let level = 'ad';
        if (config.fields) {
          level = this.requestLevel(config.fields);
        }

        otherParams = {
          advertiser_id: config.account_id,
          start_date: start,
          end_date: end,
          fields: this.arrayToString(subsetFields(tiktokDimensions.concat(tiktokMetrics), config.fields)),
          page_size: 1000,
          ...config.page
        };

        // Group by optimization - case that id not asked by the client
        const groupBy = tiktokGroupBy;
        if (subsetFields(tiktokDimensions, config.fields).length > 0 ||
          (config.fields && config.fields.includes('effect_cnt'))) {
          groupBy.push('STAT_GROUP_BY_FIELD_ID');
        }
        otherParams.group_by = this.arrayToString(groupBy);

        req = await this.provider.request(`reports/${level}/get/`, account.token, 'ads', otherParams);
        res = (req.data as any).list;

        console.log("ads INFO: ", res);

        report = res.map((datum: any) => {
          datum.date = datum.stat_datetime;
          delete datum.stat_datetime;

          datum.effect_cnt = datum.effect_cnt === '-' ? null : datum.effect_cnt;

          return datum;
        });
        return new DataResponse(report, res.extras);

      case 'campaigns_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page
        };

        req = await this.provider.request('campaign/get/', account.token, 'campaigns', otherParams);
        res = (req.data as any).list;

        report = res.map((datum: any) => {
          delete datum.advertiser_id;

          return datum
        });
        return new DataResponse(report, res.extras);

      case 'adsgroups_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page
        };

        req = await this.provider.request('adgroup/get/', account.token, 'campaigns', otherParams);
        res = (req.data as any).list;

        report = res.map((datum: any) => ({
          create_time: datum.create_time,
          modify_time: datum.modify_time,
          schedule_start_time: datum.schedule_start_time,
          schedule_end_time: datum.schedule_end_time,
          schedule_type: datum.schedule_type,

          adgroup_id: datum.adgroup_id,
          campaign_id: datum.campaign_id,

          adgroup_name: datum.adgroup_name,

          bid_type: datum.bid_type,
          conversion_bid: datum.conversion_bid,

          budget: datum.budget,
          budget_mode: datum.budget_mode,
          bid: datum.bid,
          status: datum.status,

          optimize_goal: datum.optimize_goal

        }));
        return new DataResponse(report, res.extras);

      case 'ads_dimensions':
        otherParams = {
          advertiser_id: config.account_id,
          page_size: 1000,
          ...config.page
        };
        req = await this.provider.request('ad/get/', account.token, 'ads_dimensions', otherParams);
        res = (req.data as any).list;

        report = res.map((datum: any) => ({
          ad_id: datum.ad_id,
          adgroup_id: datum.adgroup_id,
          campaign_id: datum.campaign_id,

          create_time: datum.create_time,
          modify_time: datum.modify_time,

          // TODO host for images ids (need to be tested): https://p21-ad-sg.ibyteimg.com/origin/${image_id}
          // TODO: http://p0.ipstatp.com/origin/${image_id}
          image_url: `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`,
          landing_page_url: datum.landing_page_url,

          ad_text: datum.ad_text,
          ad_name: datum.ad_name,
          call_to_action: datum.call_to_action,
          status: datum.status
        }));
        return new DataResponse(report, res.extras);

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
}
