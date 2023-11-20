import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TwitterAccount, TwitterOAuthProvider} from './twitter.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem} from '@pma/shared/types/connector';
import {accountsService} from '../../services';

type TwitterType = 'account' | 'tweets' | 'tweets_organic';

export interface TwitterReportDataConfig extends ReportDataConfig {
  type: TwitterType;
  page?: any;
}

export class TwitterConnector extends MigratedDataConnector<
  TwitterAccount,
  TwitterOAuthProvider,
  TwitterReportDataConfig
> {
  title = 'Twitter Analytics';
  wwwConnectorId = 'twitter';

  mainKey = 'accountId';

  lifetimeReporting: any = {
    account: ['date', [this.mainKey]],
  };

  dateRangeSensitive = {
    account: Infinity,
    tweets: Infinity,
    tweets_organic: Infinity,
  };

  dataStudioConfig = {
    appsScriptId: '1Q6Z7h9SVjIgPIQrbV5Csp8zZnl49goemfeQsTTF6oWzbWsli6ww7ftQC',
    deploymentId: 'AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c',
    templateId: '4eab51c1-f36a-42da-9e88-ab32f2cf2a1d',
  };

  tablesJoin = {
    tweets_organic: {
      tweets: {
        isUnique: true,
        keys: ['tweet_id'],
      },
    },
  };

  reportTypes: TwitterType[] = ['account', 'tweets', 'tweets_organic'];

  constructor() {
    super('twitter_analytics', new TwitterOAuthProvider());
    this.init();
  }

  async adAccount(account: TwitterAccount) {
    const adAccounts = await this.provider.requestSync('accounts', account.token, 'get');

    // search for ad account that promotes this twitter account
    for (const adAccount of adAccounts) {
      // https://developer.twitter.com/en/docs/twitter-ads-api/campaign-management/api-reference/promotable-users
      const promotableUsers = await this.provider.requestSync(
        'accounts/' + adAccount.id + '/promotable_users',
        account.token,
        'get',
        {
          count: 1000,
        }
      );

      const isPromoted = promotableUsers.some((u: any) => u.user_id === account.id);
      if (isPromoted) {
        return adAccount.id;
      }
    }

    return undefined;
  }

  async accountConfig(account: TwitterAccount): Promise<ConfigItem[]> {
    const adAccount = await this.adAccount(account);
    if (adAccount) {
      await accountsService.update(this.provider.id(account), {adAccount});
    }

    return super.accountConfig(account);
  }

  async reportData(account: TwitterAccount, dateRange: DateRange, config: TwitterReportDataConfig) {
    let req: DataResponse, res: any[] | any, report: any[];
    switch (config.type) {
      case 'account':
        req = await this.provider.request('account/verify_credentials', account.token, 'regularAPI');
        res = req.data;

        const today = toShortISO(new Date());

        const accountReport = {
          date: today,
          name: res.name,
          screen_name: res.screen_name,
          followers_count: res.followers_count,
          friends_count: res.friends_count,
          listed_count: res.listed_count,
          favourites_count: res.favourites_count,
          statuses_count: res.statuses_count,
        };

        const statusReport = !('status' in res)
          ? {}
          : {
              status_text: res.status.text,
              status_retweet_count: res.status.retweet_count,
              status_favorite_count: res.status.favorite_count,
            };

        report = [{...accountReport, ...statusReport}];

        return new DataResponse(report);
      case 'tweets_organic':
        return new DataResponse([]);
      case 'tweets':
        if (!account.adAccount) {
          return new DataResponse([]);
        }

        // https://developer.twitter.com/en/docs/twitter-ads-api/creatives/api-reference/tweets
        req = await this.provider.request(`accounts/${account.adAccount}/tweets`, account.token, 'get', {
          count: 1000,
          tweet_type: 'PUBLISHED',
          timeline_type: 'ORGANIC',
          trim_user: true,
          tweet_mode: 'extended', // #3352
          exclude_replies: true,
          user_id: account.id, // get only main account tweets
          ...config.page,
        });
        res = req.data;

        report = res.map((datum: any) => {
          const url = 'https://twitter.com/i/web/status/' + datum.id_str;
          const attachedUrl = datum.entities.urls.length ? datum.entities.urls[0].expanded_url : null;
          // tweet media
          let main_media_url = null;
          let all_media = null;
          if ('extended_entities' in datum && 'media' in datum.extended_entities) {
            main_media_url = datum.extended_entities.media[0].media_url_https;
            all_media = datum.extended_entities.media.map((m: any) => m.media_url_https).join(', ');
          }

          return {
            date: new Date(datum.created_at),
            tweet_id: datum.id_str,
            text: datum.full_text,
            author_id: datum.user.id_str,
            url,
            attachedUrl,
            main_media_url,
            all_media,
            retweet_count: datum.retweet_count,
            favorite_count: datum.favorite_count,
          };
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
