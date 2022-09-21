import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {PinterestAccount} from '../../../pinterest.account';

export type PinterestAdsAdsReportConfig = ReportDataConfig;

export class PinterestAdsAdsReport extends DateInvariantConnectorReport<PinterestAccount, PinterestAdsAdsReportConfig> {
  type = 'ads';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
    campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']},
  };

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsAdsReportConfig) {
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
