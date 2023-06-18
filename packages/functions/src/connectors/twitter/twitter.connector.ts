import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TwitterAccount, TwitterOAuthProvider} from './twitter.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';

type TwitterType = 'account' | 'tweets' | 'tweets_organic';

export interface TwitterReportDataConfig extends ReportDataConfig {
  type: TwitterType;
  page?: string;
}

export class TwitterConnector extends DataConnector<TwitterAccount, TwitterOAuthProvider, TwitterReportDataConfig> {
  title = 'Twitter Analytics';
  wwwConnectorId = 'twitter';

  mainKey = 'accountId';

  lifetimeReporting: any = {
    account: ['date', [this.mainKey]],
    // tweets: ['date', ['tweet_id']] // TODO at 2021-02-26 roll to V2 as lifetime and monitor the limits at https://developer.twitter.com/en/portal/dashboard
  };

  dateRangeSensitive = {
    account: Infinity,
    tweets: Infinity,
    tweets_organic: Infinity,
  };

  dataStudioConfig = {
    appsScriptId: '1Q6Z7h9SVjIgPIQrbV5Csp8zZnl49goemfeQsTTF6oWzbWsli6ww7ftQC',
    deploymentId: 'AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c',
    templateId: 'a0afda86-b7dc-4448-9f9d-cc13358f307f',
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

  // getUniqueParams(type: string): any {
  //   switch (type) {
  //     case 'tweets':
  //       return {
  //         expansions: 'attachments.media_keys',
  //         'tweet.fields': 'created_at,author_id,entities,attachments,public_metrics',
  //         'media.fields': 'url',
  //       };
  //     case 'tweets_organic':
  //       return {
  //         'tweet.fields': 'created_at,organic_metrics'
  //       };
  //   }
  // }

  // buildData(type: 'tweets' | 'tweets_organic', data: any): any[] {
  //   switch (type) {
  //     case 'tweets':
  //       return data.data.map((datum: any) => {
  //         const url = 'https://twitter.com/i/web/status/' + datum.id;
  //         const attachedUrl = datum.entities ? datum.entities.urls ? datum.entities.urls[0].url : null : null;
  //
  //         // Create an images dictionary
  //         const imageUrlDict: Dictionary<string> = {};
  //         if (data.includes && data.includes.media) {
  //           data.includes.media.forEach((media: any) => imageUrlDict[media.media_key] = media.url);
  //         }
  //
  //         // tweet media
  //         let imageUrl, allImagesUrl;
  //         if (datum.attachments && datum.attachments.media_keys) {
  //           imageUrl = imageUrlDict[datum.attachments.media_keys[0]];
  //           allImagesUrl = datum.attachments.media_keys.map((k: any) => imageUrlDict[String(k)]).join(', ');
  //         }
  //
  //         const likeCount = datum.public_metrics.like_count;
  //         delete datum.public_metrics.like_count;
  //
  //         return {
  //           date: new Date(datum.created_at),
  //           tweet_id: datum.id,
  //           text: datum.text.split('\n').join(' '),
  //           author_id: datum.author_id,
  //           url,
  //           attachedUrl,
  //
  //           main_media_url: imageUrl,
  //           all_media: allImagesUrl,
  //
  //           ...datum.public_metrics, // metrics
  //           favorite_count: likeCount // preserve v1 metric name
  //         };
  //       });
  //     case 'tweets_organic':
  //       return data.data.map((datum: any) => {
  //         return {
  //           date: new Date(datum.created_at),
  //           tweet_id: datum.id,
  //           organic: datum.organic_metrics
  //         };
  //       });
  //   }
  // }

  async reportData(account: TwitterAccount, dateRange: DateRange, config: TwitterReportDataConfig) {
    let req: DataResponse, res: any[] | any, report: any[];
    switch (config.type) {
      case 'account':
        req = await this.provider.request('account/verify_credentials', account.token, 'account');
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
        return new DataResponse([]);
      //       case 'tweets_organic':
      //         // const next = config.page ? {pagination_token: config.page} : undefined;
      //         // const params: any = {
      //         //   // exclude: 'replies', // (in v1 exclude_replies: true,)
      //         //   max_results: 100,
      //         //   start_time: dateRange.start.toISOString(),
      //         //   ...this.getUniqueParams(config.type),
      //         //   ...next
      //         // };
      //         //
      //         // // TODO check 3200 tweets condition. returns [] / error ?
      //         // req = await this.provider.request(`users/${account.id}/tweets`, account.token, 'tweets', params, {
      //         //   version: '2',
      //         //   extension: false,
      //         // });
      //         // res = req.data;
      //         //
      //         // report = [];
      //         // if (res.data) {
      //         //   report = this.buildData(config.type, res);
      //         // }
      //         //
      //         // return new DataResponse(report, req.extras);
      //
      //         // start v1 report

      // const next = config.page ? {max_id: config.page} : undefined; // pagination next tweet id
      // const params: any = {
      //   tweet_mode: 'extended', // #3352
      //   trim_user: true,
      //   exclude_replies: true,
      //   count: 200,
      //   ...next,
      // };
      //
      // // TODO check 3200 tweets condition. returns [] / error ?
      // req = await this.provider.request('statuses/user_timeline', account.token, 'tweets', params, dateRange.start);
      // res = req.data;
      //
      // report = res.map((datum: any) => {
      //   const url = 'https://twitter.com/i/web/status/' + datum.id_str;
      //   const attachedUrl = datum.entities.urls.length ? datum.entities.urls[0].expanded_url : null;
      //   // tweet media
      //   let main_media_url = null;
      //   let all_media = null;
      //   if ('extended_entities' in datum && 'media' in datum.extended_entities) {
      //     main_media_url = datum.extended_entities.media[0].media_url_https;
      //     all_media = datum.extended_entities.media.map((m: any) => m.media_url_https).join(', ');
      //   }
      //   return {
      //     date: new Date(datum.created_at),
      //     tweet_id: datum.id_str,
      //     text: datum.full_text,
      //     author_id: datum.user.id_str,
      //     url,
      //     attachedUrl,
      //     main_media_url,
      //     all_media,
      //     retweet_count: datum.retweet_count,
      //     favorite_count: datum.favorite_count,
      //   };
      // });
      //
      // return new DataResponse(report, req.extras);
      // end v1 report
      default:
        throw new Error('Must supply type');
    }
  }
}
