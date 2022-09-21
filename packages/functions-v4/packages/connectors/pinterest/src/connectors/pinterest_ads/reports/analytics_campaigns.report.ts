import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';

export type PinterestAdsAnalyticsCampaignsReportConfig = ReportDataConfig;

export class PinterestAdsAnalyticsCampaignsReport extends ConnectorReport<
  PinterestAccount,
  PinterestAdsAnalyticsCampaignsReportConfig
> {
  type = 'analytics_campaigns';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}};

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsAnalyticsCampaignsReportConfig) {
    // TODO
    /*
    ${this.functionBody(this.connector.reportData.toString())}
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: PinterestAccount) {
    // TODO
    /*
    ${this.functionBody(this.connector.queries.toString())}
    */
    return [];
  }
}
