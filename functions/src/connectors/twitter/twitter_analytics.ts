import {ProfileObj} from '../../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
import {Twitter} from './twitter';

export class TwitterAnalytics<T = 'account' | 'tweets'> extends Twitter {
  title = 'Twitter Analytics';

  timeTravel = {
    account: ['date', ['accountId']]
  };

  appsScriptIds = ['1Q6Z7h9SVjIgPIQrbV5Csp8zZnl49goemfeQsTTF6oWzbWsli6ww7ftQC'];

  constructor(ref, zoho: ZohoSubscriptionManager, service = 'analytics') {
    super(ref, zoho, service);
  }

  // tweetId is a bigInt, so we have problem with doing tweetId -1.
  // in function: tweetId as a String - returns tweetId -1
  nextTweet(tweetId: String) {
    // tweetId without last digit
    const number1 = tweetId.slice(0, tweetId.length - 1);
    let number2;
    // last digit check
    const x = Number(tweetId.substr(tweetId.length - 1));
    if (x === 0) {
      return this.nextTweet(number1).concat('', '9');
    } else {
      number2 = (x - 1).toString();
      // case zero ms-digit
      if (number1.length === 0 && number2 === '0') {
        return '';
      }
      return number1.concat('', number2);
    }
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: {
                   type: T,
                   fields?: string[]
                 }): Promise<any[]> {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token;

    const today = new Date();

    switch (<any>config.type) {
      case 'account':
        const res = await this.request('account/verify_credentials', accessToken, 'account');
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

        return [{...accountReport, ...statusReport}];
      case 'tweets':
        let lastTweetDate, lastTweetId, tweetsArray;
        let has_more = true;
        let tweets = [];

        const params: any = {
          trim_user: true,
          exclude_replies: true,
          count: 200,
        };

        // TODO check 3200 tweets condition. returns [] / error ?
        do {
          tweetsArray = await this.request('statuses/user_timeline', accessToken, 'tweets', params);
          if (tweetsArray.length === 0) {
            has_more = false;
          } else {
            lastTweetDate = new Date(tweetsArray[tweetsArray.length - 1].created_at);
            lastTweetId = tweetsArray[tweetsArray.length - 1].id_str;

            tweets = tweets.concat(tweetsArray);
            params.max_id = this.nextTweet(lastTweetId);
          }
        } while (lastTweetDate > dateRange.start && has_more);

        return tweets.map(datum => {
          // tweet media
          let main_media_url = null;
          let all_media = null;
          if ('extended_entities' in datum && 'media' in datum.extended_entities) {
            main_media_url = datum.extended_entities.media[0].media_url_https;
            all_media = datum.extended_entities.media.map(m => m.media_url_https).join(', ');
          }

          return {
            date: new Date(datum.created_at),
            tweet_id: datum.id_str,
            text: datum.text,
            author_id: datum.user.id_str,
            main_media_url,
            all_media,
            retweet_count: datum.retweet_count,
            favorite_count: datum.favorite_count
          }
        });
      default:
        throw new Error('Must supply type');
    }
  }

  queries(profile: ProfileObj) {
    const configs = [{accountId: this.id(profile)}];

    return {
      account: configs,
      tweets: configs
    };
  }

}
