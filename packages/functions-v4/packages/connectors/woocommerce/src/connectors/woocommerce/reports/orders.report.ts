import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceOrdersLineItemsReport, WoocommerceOrdersLineItemsReportConfig} from './orders_line_items.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type WoocommerceOrdersReportConfig = WoocommerceOrdersLineItemsReportConfig;

export class WoocommerceOrdersReport extends WoocommerceOrdersLineItemsReport {
  type = 'orders';
  isCache = true;

  isDateRangeExclusive = true;

  joins = {orders_dimensions: {canUseQuery: true, isUnique: true, keys: ['order_id', 'siteId']}};

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersReportConfig) {
    const orders = await super.report(account, dateRange, config);

    return new DataResponse(orders.data.orders, orders.extras);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  reportQueries(account: WoocommerceAccount): Dictionary[] {
    return [];
  }
}
