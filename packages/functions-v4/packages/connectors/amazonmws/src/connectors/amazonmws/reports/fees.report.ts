import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

export interface AmazonMwsFeesReportConfig extends ReportDataConfig {
  marketplace_id?: string;
}

export class AmazonMwsFeesReport extends ConnectorReport<AmazonMwsAccount, AmazonMwsFeesReportConfig> {
  type = 'fees';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 180;

  isDateRangeExclusive = true;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsFeesReportConfig) {
    const client = AmazonMwsAuth.getClient(account);
    const today = new Date();
    const earliest = new Date(today.getTime() - 179 * dayTime); // fees can fetch only 180 days back from today
    const latest = today; // case of end date in the future (because of dateRangeExclusive issue)
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    if (dateRange.end > latest) {
      dateRange.end = latest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }

    dateRange.start.setTime(dateRange.start.getTime() - dateRange.start.getTimezoneOffset() * 60 * 1000);
    dateRange.end.setTime(dateRange.end.getTime() - dateRange.end.getTimezoneOffset() * 60 * 1000);

    const otherParams = config.page
      ? {query: {NextToken: config.page}}
      : {
          query: {
            PostedAfter: toShortISO(dateRange.start),
            PostedBefore: toShortISO(dateRange.end),
          },
        };
    return await client.fees(otherParams);
  }

  queries(account: AmazonMwsAccount) {
    return [];
  }
}
