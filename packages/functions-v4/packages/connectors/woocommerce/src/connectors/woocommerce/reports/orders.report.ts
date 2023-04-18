import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceOrdersLineItemsReport, WooCommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {statusReportFilter} from '../config/woocommerce.config';

export interface WooCommerceOrdersReportConfig extends WooCommerceOrdersLineItemsReportConfig {
  status?: string | string[];
}

export class WooCommerceOrdersReport extends WooCommerceOrdersLineItemsReport {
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

  async report(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceOrdersReportConfig) {
    const orders = await super.report(account, dateRange, config);

    return new DataResponse(orders.data.orders, orders.extras);
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  filters(config: WooCommerceOrdersReportConfig) {
    return statusReportFilter(config.status!);
  }
}
