import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TwitterAccount} from '../../../twitter.account';

export type TwitterTweetsOrganicReportConfig = ReportDataConfig;

export class TwitterTweetsOrganicReport extends ConnectorReport<TwitterAccount, TwitterTweetsOrganicReportConfig> {
  type = 'tweets_organic';

  maxReportDays = Infinity;

  joins = {tweets: {isUnique: true, keys: ['tweet_id']}};

  async report(account: TwitterAccount, dateRange: DateRange, config: TwitterTweetsOrganicReportConfig) {
    return new DataResponse([], []);
  }

  queries(account: TwitterAccount) {
    return [];
  }

  reportQueries(account: TwitterAccount) {
    return [{accountId: account.id}];
  }
}
