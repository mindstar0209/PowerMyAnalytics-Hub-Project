import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAuth} from '../../../auth/twitter.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export type TwitterAccountReportConfig = ReportDataConfig;

export class TwitterAccountReport extends LifetimeConnectorReport<TwitterAccount, TwitterAccountReportConfig> {
  type = 'account';

  groupKeys = ['accountId', 'date'];

  maxReportDays = Infinity;

  async report(account: TwitterAccount, dateRange: DateRange, config: TwitterAccountReportConfig) {
    const client = TwitterAuth.getClient(account);

    const accountInfo = await client.accountInfo();

    const today = toShortISO(new Date());
    const accountReport = {
      date: today,
      name: accountInfo.name,
      screen_name: accountInfo.screen_name,
      followers_count: accountInfo.followers_count,
      friends_count: accountInfo.friends_count,
      listed_count: accountInfo.listed_count,
      favourites_count: accountInfo.favourites_count,
      statuses_count: accountInfo.statuses_count,
    };

    const statusReport = !('status' in accountInfo)
      ? {}
      : {
          status_text: accountInfo.status.text,
          status_retweet_count: accountInfo.status.retweet_count,
          status_favorite_count: accountInfo.status.favorite_count,
        };

    const report = [{...accountReport, ...statusReport}];

    return new DataResponse(report);
  }

  queries(account: TwitterAccount) {
    return [{accountId: account.id}];
  }
}
