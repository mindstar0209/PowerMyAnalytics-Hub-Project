import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WoocommerceOrdersLineItemsReport, WoocommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import {statusReportFilter} from '../config/woocommerce.config';

export interface WoocommerceLineItemsReportConfig extends WoocommerceOrdersLineItemsReportConfig {
  status?: string | string[];
}

export class WoocommerceLineItemsReport extends WoocommerceOrdersLineItemsReport {
  isCache = true;

  type = 'line_items';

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
    return [];
  }

  reportQueries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  filters(config: WoocommerceLineItemsReportConfig) {
    return statusReportFilter(config.status!);
  }
}
