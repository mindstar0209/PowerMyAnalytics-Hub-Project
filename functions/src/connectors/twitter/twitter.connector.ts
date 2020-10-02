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
        res = req.data as any;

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
        const next = config.page ? {max_id: config.page} : undefined; // pagination next tweet id
        const params: any = {
          trim_user: true,
          exclude_replies: true,
          count: 200,
          ...next
        };

        // TODO check 3200 tweets condition. returns [] / error ?
        req = await this.provider.request('statuses/user_timeline', account.token, 'tweets', params, dateRange.start);
        res = req.data as any;

        report = res.map((datum: any) => {
          const url = 'https://twitter.com/i/web/status/' + datum.id_str;
          const attachedUrl = datum.entities.urls.length > 0 ? datum.entities.urls[0].expanded_url : null;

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
            text: datum.text,
            author_id: datum.user.id_str,
            url,
            attachedUrl,
            main_media_url,
            all_media,
            retweet_count: datum.retweet_count,
            favorite_count: datum.favorite_count
          }
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
