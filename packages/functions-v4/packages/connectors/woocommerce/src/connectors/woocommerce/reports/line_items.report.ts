import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WoocommerceOrdersLineItemsReport} from './orders_line_items.report';

export type WoocommerceLineItemsReportConfig = ReportDataConfig;

export class WoocommerceLineItemsReport extends WoocommerceOrdersLineItemsReport {
  mainKey = 'siteId';

  type = 'line_items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  joins = {
    orders_dimensions: {
      canUseQuery: true,
      isUnique: true,
      keys: ['order_id', 'siteId'],
      extra: {
        customers: {
          isUnique: true,
          keys: ['customer_id', 'siteId'],
        },
      },
    },
    inventory: {
      isUnique: true,
      keys: ['product_id', 'siteId'],
    },
  };

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceLineItemsReportConfig) {
    const line_items = await super.report(account, dateRange, config);

    return new DataResponse(line_items.data.line_items, line_items.extras);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
