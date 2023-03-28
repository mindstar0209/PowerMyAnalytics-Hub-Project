import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WoocommerceOrdersLineItemsReport} from './orders_line_items.report';

export type WoocommerceOrdersDimensionsReportConfig = ReportDataConfig;

export class WoocommerceOrdersDimensionsReport extends WoocommerceOrdersLineItemsReport {
  mainKey = 'siteId';

  type = 'orders_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  joins = {
    customers: {
      isUnique: true,
      keys: ['customer_id', 'siteId'],
    },
  };

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersDimensionsReportConfig) {
    const orders_dimensions = await super.report(account, dateRange, config);

    return new DataResponse(orders_dimensions.data.orders_dimensions, orders_dimensions.extras);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
