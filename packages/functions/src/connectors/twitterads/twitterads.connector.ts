import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TwitterAdsAccount, TwitterAdsOAuthProvider} from "./twitterads.oauth";
import {Token} from "simple-oauth2";
import {ConfigItem} from "../../../../shared/types/connector";
import {accountsService} from "../../services";
import {TwitterAdsMicroCurrencyFields} from "./twitterads.config";
import {Dictionary} from "../../../../shared/interfaces/dictionary.interface";

// 'account_analytics', 'campaign_analytics' deprecated
export type TwitterAdsType =
  'campaigns'
  | 'line_items'
  | 'promoted_tweets'
  | 'funding_instruments'
  | 'analytics'
  | 'analytics_platforms'
  | 'analytics_age'
  | 'analytics_gender'
  | 'analytics_languages'
  | 'analytics_locations'
  | 'promoted_tweet_analytics'
  | 'creative_analytics'
  | 'funding_analytics';

export interface TwitterAdsReportDataConfig extends ReportDataConfig {
  type: TwitterAdsType;
  account_id: string,
  country_id?: string,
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

// for line item level analytics report
const analyticsJoin = {
  line_items: {
    isUnique: true,
    keys: ['line_item_id'],
    extra: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id']
      }
    }
  }
};

export class TwitterAdsConnector extends DataConnector<TwitterAdsAccount, TwitterAdsOAuthProvider, TwitterAdsReportDataConfig> {
  configMainKey = 'account_id';

  dateRangeSensitive = {
    analytics: 44, // Can only query 45 day at a time
    analytics_platforms: 44,
    analytics_age: 44,
    analytics_gender: 44,
    analytics_languages: 44,
    analytics_locations: 44,
    promoted_tweet_analytics: 44,
    creative_analytics: 44,
    funding_analytics: 44,
  };

  dateRangeExclusive = new Set<TwitterAdsType>(['analytics', 'analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics']);
  // TODO active dontFetch after getting all fields in schema
  // dontFetch = new Set(['analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'analytics_regions']);
  dateRangeInvariant = new Set<TwitterAdsType>(['campaigns', 'line_items', 'promoted_tweets', 'funding_instruments']);

  tablesPriority = ['analytics', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics'];

  tablesJoin = {
    analytics: analyticsJoin,
    analytics_platforms: analyticsJoin,
    analytics_age: analyticsJoin,
    analytics_gender: analyticsJoin,
    analytics_languages: analyticsJoin,
    analytics_locations: analyticsJoin,
    analytics_regions: analyticsJoin,
    promoted_tweet_analytics: {
      promoted_tweets: {
        isUnique: true,
        keys: ['promoted_tweet_id'],
        extra: analyticsJoin
      }
    },
    line_items: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id']
      }
    },
    promoted_tweets: analyticsJoin
  };

  dataStudioConfig = {
    appsScriptId: '1N1VPPhjH8KA2GtGeC8xmqoSKOOdGY91WCuADq_XWxrKM-AGC1IgQd_Sd',
    deploymentId: 'AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c', // TODO
    templateId: 'a0afda86-b7dc-4448-9f9d-cc13358f307f' // TODO
  };

  reportTypes: TwitterAdsType[] = ['campaigns', 'line_items', 'promoted_tweets', 'funding_instruments', 'analytics', 'analytics_platforms', 'analytics_age', 'analytics_gender', 'analytics_languages', 'analytics_locations', 'promoted_tweet_analytics', 'creative_analytics', 'funding_analytics'];

  constructor() {
    super('twitterads', new TwitterAdsOAuthProvider());
    this.init();
  }

  async accounts(token: Token): Promise<TwitterAdsSubAccount[]> {
    const accounts = await this.provider.requestSync('accounts', token, 'get');

    return accounts.filter((a: any) => a.approval_status === 'ACCEPTED').map((a: any) => ({
      id: a.id,
      name: a.name,
      timezone: a.timezone,
      approval_status: a.approval_status
    }));
  }

  async countries(token: Token): Promise<TwitterAdsCountry[]> {
    const countries = await this.provider.requestSync('targeting_criteria/locations', token, 'get', {
      location_type: 'COUNTRIES'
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
          value: a.id
        }))
      },
      {
        type: 'SELECT_SINGLE',
        name: 'country_id',
        displayName: 'Countries',
        helpText: 'Select the country to report on by regions',
        integrations: {
          ga: false
        },
        options: countries.map(a => ({label: a.name + ' (' + a.id + ')', value: a.id}))
      }
    ];
  }


  async reportData(account: TwitterAdsAccount, dateRange: DateRange, config: TwitterAdsReportDataConfig) {
    let req: DataResponse, res: any[] | any, report: any[];
    // switch (config.type) {
    //   default:
    //     throw new Error('Must supply type');
    // }

    // Dimensions reports
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(`accounts/${config.account_id}/campaigns`, account.token, 'get', {count: 1000, ...config.page});
        res = req.data;

        report = res.map((datum: any) => {
          datum.campaign_id = datum.id;
          delete datum.id;
          datum.campaign_name = datum.name;
          delete datum.name;

          datum.reasons_not_servable = datum.reasons_not_servable ? datum.reasons_not_servable.join(',') : null;

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'line_items':
        req = await this.provider.request(`accounts/${config.account_id}/line_items`, account.token, 'get', {count: 1000, ...config.page});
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

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'promoted_tweets':
        req = await this.provider.request(`accounts/${config.account_id}/promoted_tweets`, account.token, 'get', {
          count: 100, // count must be 100 because of te next request of getting the actual tweets
          ...config.page
        });
        res = req.data;

        report = res.map((datum: any) => {
          datum.promoted_tweet_id = datum.id;
          delete datum.id;

          return datum;
        });

        // get tweets
        const tweetsReq = await this.provider.request('statuses/lookup', account.token, 'regularAPI', {
          id: report.map(t => t.tweet_id).join(','),
          trim_user: true,
          include_entities: false,
        });
        const tweetsRes = tweetsReq.data;

        // map tweet_id -> tweet.text
        const tweets: Dictionary = {};
        tweetsRes.forEach((t: any) => {
          tweets[t.id_str] = t.text;
        });

        // add tweet text to promoted tweet dimensions
        report.forEach((datum: any) => {
          datum.text = tweets[datum.tweet_id];
        });

        return new DataResponse(report, req.extras);
      case 'funding_instruments':
        req = await this.provider.request(`accounts/${config.account_id}/funding_instruments`, account.token, 'get', {count: 1000, ...config.page});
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

    return new DataResponse([]);
  }

  private adAccountName(adAccount: TwitterAdsSubAccount) {
    return adAccount.name;
  }
}
