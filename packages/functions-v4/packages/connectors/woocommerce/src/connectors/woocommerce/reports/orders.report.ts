import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceOrdersLineItemsReport, WoocommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {statusReportFilter} from '../config/woocommerce.config';

export interface WoocommerceOrdersReportConfig extends WoocommerceOrdersLineItemsReportConfig {
  status?: string | string[];
}

export class WoocommerceOrdersReport extends WoocommerceOrdersLineItemsReport {
  type = 'orders';

  isCache = true;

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

  filters(config: WoocommerceOrdersReportConfig) {
    return statusReportFilter(config.status!);
  }
}
