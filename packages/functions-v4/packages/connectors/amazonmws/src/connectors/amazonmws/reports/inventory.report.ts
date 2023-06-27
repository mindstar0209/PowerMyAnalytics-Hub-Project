import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {BaseListingReports} from './_baseListingReports';

export type AmazonMwsInventoryReportConfig = ReportDataConfig;

export class AmazonMwsInventoryReport extends BaseListingReports {
  type = 'inventory';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = Infinity;

  joins = {estimated_fee: {keys: ['seller_sku', 'marketplace_id'], onlyLastRow: true}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsInventoryReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport() {}

  queries(account: AmazonMwsAccount) {
    return [];
  }
}
