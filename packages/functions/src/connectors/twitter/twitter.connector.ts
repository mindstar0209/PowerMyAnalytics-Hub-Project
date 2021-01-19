import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TwitterAccount, TwitterOAuthProvider} from './twitter.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';

type TwitterType = 'account' | 'tweets';

export interface TwitterReportDataConfig extends ReportDataConfig {
  type: TwitterType;
  page?: string;
}

export class TwitterConnector extends DataConnector<TwitterAccount, TwitterOAuthProvider, TwitterReportDataConfig> {
  title = 'Twitter Analytics';

  mainKey = 'accountId';

  lifetimeReporting: any = {
    account: ['date', [this.mainKey]]
  };

  dateRangeSensitive = {
    tweets: Infinity,
    account: Infinity
  };

  dataStudioConfig = {
    appsScriptId: '1Q6Z7h9SVjIgPIQrbV5Csp8zZnl49goemfeQsTTF6oWzbWsli6ww7ftQC',
    deploymentId: 'AKfycbyuHGP0JwDlevtwlwY-jI_dHqEokgcyG3l_ejBC8_cSY78UrbB8i17c',
    templateId: 'a0afda86-b7dc-4448-9f9d-cc13358f307f'
  };

  reportTypes: TwitterType[] = ['account', 'tweets'];

  constructor() {
    super('twitter_analytics', new TwitterOAuthProvider());
  }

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
          statuses_count: res.statuses_count
        };

        const statusReport = !('status' in res) ? {} : {
          status_text: res.status.text,
          status_retweet_count: res.status.retweet_count,
          status_favorite_count: res.status.favorite_count
        };

        report = [{...accountReport, ...statusReport}];

        return new DataResponse(report);
      case 'tweets':
        // TODO make 2 tables of clicks with unique key, one it this table and one with date, tweetId and Organic metrics. add join.
        // TODO pagination of 100 entities at time, stop fetching when get to start date
        // const next = config.page ? {max_id: config.page} : undefined; // pagination next tweet id
        const params: any = {
          // exclude_replies: true, // TODO find how to make it in V2
          max_results: 100,
          start_time: dateRange.start.toISOString(),
          'tweet.fields': 'created_at,author_id,public_metrics,entities,attachments',
          'media.fields': 'preview_image_url,url', // TODO Don't work - more investigation - account with media twitter-99683253
          // ...next
        };

        // TODO check 3200 tweets condition. returns [] / error ?
        req = await this.provider.request(`users/${account.id}/tweets`, account.token, 'tweets', params, {
            version: '2',
            extension: false,
          });
        res = req.data.data;

        report = res.map((datum: any) => {
          const url = 'https://twitter.com/i/web/status/' + datum.id;
          const attachedUrl = datum.entities ? datum.entities.urls ? datum.entities.urls[0].expanded_url : null : null;

          // // tweet media
          // let main_media_url = null;
          // let all_media = null;
          // if ('extended_entities' in datum && 'media' in datum.extended_entities) {
          //   main_media_url = datum.extended_entities.media[0].media_url_https;
          //   all_media = datum.extended_entities.media.map((m: any) => m.media_url_https).join(', ');
          // }

          return {
            date: new Date(datum.created_at),
            tweet_id: datum.id,
            text: datum.text,
            author_id: datum.author_id,
            url,
            attachedUrl,
            // main_media_url,
            // all_media,
            ...datum.public_metrics
          };
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
