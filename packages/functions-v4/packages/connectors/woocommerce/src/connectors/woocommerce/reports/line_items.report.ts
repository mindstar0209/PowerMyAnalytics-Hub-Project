import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WooCommerceOrdersLineItemsReport, WooCommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import {orderStatusReportFilter} from '../config/woocommerce.config';

export interface WooCommerceLineItemsReportConfig extends WooCommerceOrdersLineItemsReportConfig {
  status?: string | string[];
}

export class WooCommerceLineItemsReport extends WooCommerceOrdersLineItemsReport {
  type = 'line_items';

  isCache = true;

  parent = new WooCommerceOrdersLineItemsReport();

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

  async report(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceLineItemsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return new DataResponse(report.data.line_items, report.extras);
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  filters(config: WooCommerceLineItemsReportConfig) {
    return orderStatusReportFilter(config.status!);
  }
}
