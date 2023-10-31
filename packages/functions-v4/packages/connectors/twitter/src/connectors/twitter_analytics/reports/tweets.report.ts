import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAuth} from '../../../auth/twitter.auth';

export type TwitterTweetsReportConfig = ReportDataConfig;

export class TwitterTweetsReport extends ConnectorReport<TwitterAccount, TwitterTweetsReportConfig> {
  type = 'tweets';

  maxReportDays = Infinity;

  async report(account: TwitterAccount, dateRange: DateRange, config: TwitterTweetsReportConfig) {
    const client = TwitterAuth.getClient(account);

    if (!account.adAccounts?.length) {
      return new DataResponse([]);
    }
    let data: any[] = [];

    // https://developer.twitter.com/en/docs/twitter-ads-api/creatives/api-reference/tweets
    for (const adAccount of account.adAccounts) {
      const tweetsReq = await client.tweets(adAccount.ad_accountId);

      const tweets = tweetsReq.data;
      if (tweets[0] === `This ads account ${adAccount.ad_accountId} does not have access to tweets.`) {
        const accessDeny = [
          {
            date: new Date(),
            adAccountId: adAccount.ad_accountId,
            subAccountName: adAccount.name,
            text: tweets[0],
          },
        ];
        data = data.concat(accessDeny);
      } else {
        const report = tweets.map((datum: any) => {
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
            adAccountId: adAccount.ad_accountId,
            subAccountName: adAccount.name,
          };
        });
        data = data.concat(report);
      }
    }

    return new DataResponse(data);
  }

  queries(account: TwitterAccount) {
    return account.adAccounts ?? [];
  }
}
