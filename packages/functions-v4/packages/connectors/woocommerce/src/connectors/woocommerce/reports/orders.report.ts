import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceOrdersLineItemsReport} from './orders_line_items.report';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type WoocommerceOrdersReportConfig = ReportDataConfig;

export class WoocommerceOrdersReport extends WoocommerceOrdersLineItemsReport {
  mainKey = 'siteId';

  type = 'orders';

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
  };

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersReportConfig) {
    const orders = await super.report(account, dateRange, config);

    return new DataResponse(orders.data.orders, orders.extras);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
