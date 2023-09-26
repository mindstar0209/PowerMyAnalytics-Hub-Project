import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAuth} from '../../../auth/twitter.auth';

export type TwitterAccountReportConfig = ReportDataConfig;

export class TwitterAccountReport extends LifetimeConnectorReport<TwitterAccount, TwitterAccountReportConfig> {
  type = 'account';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['accountId'];

  maxReportDays = Infinity;

  async report(account: TwitterAccount, dateRange: DateRange, config: TwitterAccountReportConfig) {
    // const client = TwitterAuth.getClient(account);

    // TODO
    /*
            let req, res, report;
        switch (config.type) {
            case 'account':
                req = await this.provider.request('account/verify_credentials', account.token, 'regularAPI');
                res = req.data;
                const today = (0, date_1.toShortISO)(new Date());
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
                report = [Object.assign(Object.assign({}, accountReport), statusReport)];
                return new DataResponse(report);
            case 'tweets_organic':
                return new DataResponse([]);
            case 'tweets':
                if (!account.adAccount) {
                    return new DataResponse([]);
                }
                // https://developer.twitter.com/en/docs/twitter-ads-api/creatives/api-reference/tweets
                req = await this.provider.request(`accounts/${account.adAccount}/tweets`, account.token, 'get', Object.assign({ count: 1000, tweet_type: 'PUBLISHED', timeline_type: 'ORGANIC', trim_user: true, tweet_mode: 'extended', exclude_replies: true, user_id: account.id }, config.page));
                res = req.data;
                report = res.map((datum) => {
                    const url = 'https://twitter.com/i/web/status/' + datum.id_str;
                    const attachedUrl = datum.entities.urls.length ? datum.entities.urls[0].expanded_url : null;
                    // tweet media
                    let main_media_url = null;
                    let all_media = null;
                    if ('extended_entities' in datum && 'media' in datum.extended_entities) {
                        main_media_url = datum.extended_entities.media[0].media_url_https;
                        all_media = datum.extended_entities.media.map((m) => m.media_url_https).join(', ');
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
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: TwitterAccount) {
    // TODO
    /*
            if (this.configMainKey) {
            throw new Error('Queries must be overwritten when configMainKey is set');
        }
        const configs = [{ [this.mainKey]: account.id }];
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
