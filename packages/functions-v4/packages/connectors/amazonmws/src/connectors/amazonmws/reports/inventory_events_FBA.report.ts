import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';

export type AmazonMwsInventoryEventsFBAReportConfig = ReportDataConfig;

export class AmazonMwsInventoryEventsFBAReport extends ConnectorReport<
  AmazonMwsAccount,
  AmazonMwsInventoryEventsFBAReportConfig
> {
  type = 'inventory_events_FBA';
  isBackfill = false;

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 60; // no limit by amazon, just to prevent timeout...

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsInventoryEventsFBAReportConfig) {
    return new DataResponse([]); // TODO report is deprecated #3800
  }

  queries(account: AmazonMwsAccount) {
    return [];
  }
}
